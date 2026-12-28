const allowed = /^(trending\/(all|movie|tv)\/week|movie\/(popular|top_rated|now_playing|upcoming|\d+)|tv\/(popular|top_rated|\d+|\d+\/season\/\d+)|discover\/(movie|tv)|genre\/(movie|tv)\/list|search\/multi)$/;
const hosts = ["https://api.themoviedb.org", "https://api.tmdb.org"];
const cache = new Map();
let preferred = 0;

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const path = params.get("path") ?? "";
  const token = process.env.TMDB_TOKEN;
  if (!token) return Response.json({ error: "TMDB_TOKEN is not set" }, { status: 500 });
  if (!allowed.test(path)) return Response.json({ error: "Not allowed" }, { status: 400 });

  const search = new URLSearchParams({ include_adult: "false" });
  const query = params.get("query");
  if (query) search.set("query", query.slice(0, 100));
  const genre = params.get("with_genres");
  if (genre && /^\d+$/.test(genre)) search.set("with_genres", genre);
  if (/^(movie|tv)\/\d+$/.test(path)) { search.set("append_to_response", "credits,recommendations,videos,images"); search.set("include_image_language", "en,null"); }

  const page = params.get("page");
  if (page && /^[1-5]$/.test(page)) search.set("page", page);
  const key = `${path}?${search}`;
  const headers = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < 600000) return Response.json(hit.data, { headers });

  let failure = "network error";
  for (let attempt = 0; attempt < 4; attempt++) {
    const index = (preferred + attempt) % hosts.length;
    try {
      const res = await fetch(`${hosts[index]}/3/${key}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        preferred = index;
        cache.set(key, { time: Date.now(), data });
        return Response.json(data, { headers });
      }
      if (res.status !== 429 && res.status < 500) return Response.json({ error: `TMDB error ${res.status}` }, { status: res.status });
      failure = `status ${res.status}`;
    } catch (e) {
      failure = e.cause?.code ?? e.name;
    }
    await new Promise((done) => setTimeout(done, 400 * (attempt + 1)));
  }
  if (hit) return Response.json(hit.data);
  console.error("TMDB failed:", path, failure);
  return Response.json({ error: `Could not reach TMDB (${failure})` }, { status: 502 });
}