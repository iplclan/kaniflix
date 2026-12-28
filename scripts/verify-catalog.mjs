// Checks catalog records for required fields and asks Vidly's availability API about each one.
// Usage: node scripts/verify-catalog.mjs [--offline] [--all-episodes]
import { readFileSync } from "node:fs";

const offline = process.argv.includes("--offline");
const allEpisodes = process.argv.includes("--all-episodes");
const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url)));
const titles = [...read("movies"), ...read("series")];

const problems = [];
const ids = new Set();
const checks = [];

for (const t of titles) {
  const name = t.id ?? t.title;
  for (const field of ["id", "type", "title", "description", "year", "genres", "contentRating", "rights", "addedAt"]) {
    if (t[field] === undefined || t[field] === "") problems.push(`${name}: missing "${field}"`);
  }
  if (ids.has(t.id)) problems.push(`${name}: duplicate id`);
  ids.add(t.id);
  if (!t.tmdbId) continue;

  if (t.type === "series") {
    if (!t.seasons?.length) problems.push(`${name}: series has no seasons`);
    for (const s of t.seasons ?? []) {
      for (const e of allEpisodes ? s.episodes : s.episodes.slice(0, 1)) {
        checks.push([`${name} S${s.number}E${e.number}`, `type=tv&tmdb=${t.tmdbId}&season=${s.number}&episode=${e.number}`, t.title]);
      }
    }
  } else {
    checks.push([name, `type=movie&tmdb=${t.tmdbId}`, t.title]);
  }
}

if (!offline) {
  for (const [name, query, expected] of checks) {
    const res = await fetch(`https://vidly.pro/api/available?${query}`);
    if (!res.ok) {
      problems.push(`${name}: lookup failed (HTTP ${res.status}), try again later`);
    } else {
      const data = await res.json();
      if (!data.available) problems.push(`${name}: unavailable (${data.reason})`);
      else if (data.title !== expected) console.log(`note  ${name}: Vidly calls this "${data.title}", check the tmdbId`);
    }
    // The API allows 120 requests per minute.
    await new Promise((r) => setTimeout(r, 550));
  }
}

console.log(`${titles.length} titles, ${offline ? 0 : checks.length} availability checks, ${problems.length} problem(s)`);
problems.forEach((p) => console.log(` - ${p}`));
process.exit(problems.length ? 1 : 0);
