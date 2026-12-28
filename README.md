# KANIFLIX

A Netflix-inspired movie and TV discovery app built with React, TypeScript, Vite and Tailwind.
Data comes from TMDB. Full-title playback is not connected in this phase.

## Run locally
1. `npm install`
2. Create `.env.local` containing `TMDB_TOKEN=your_tmdb_read_access_token`
3. `npm run dev`

## Deploy to Vercel
1. `npx vercel`
2. Add `TMDB_TOKEN` in the Vercel project's environment variables (no `VITE_` prefix)
3. `npx vercel --prod`

## Structure
- `api/` serverless TMDB proxy (keeps the token private)
- `src/pages/` screens
- `src/components/` shared UI
- `src/lib/` router and local storage
- `PLAYBACK_INTEGRATION.md` notes on the previous player integration

This product uses the TMDB API but is not endorsed or certified by TMDB.