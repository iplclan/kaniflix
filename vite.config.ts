import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
const tmdbDev = () => ({
  name: "tmdb-dev",
  configureServer(server: import("vite").ViteDevServer) {
    process.env.TMDB_TOKEN ||= loadEnv(server.config.mode, server.config.root, "").TMDB_TOKEN;
    server.middlewares.use("/api/tmdb", async (req, res) => {
      // @ts-ignore plain JavaScript Vercel function
      const { GET } = await import("./api/tmdb.js");
      const reply = await GET(new Request("http://localhost" + req.originalUrl));
      res.statusCode = reply.status;
      res.setHeader("content-type", "application/json");
      res.end(await reply.text());
    });
  },
});
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile(), tmdbDev()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
