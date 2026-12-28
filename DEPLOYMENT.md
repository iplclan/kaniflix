# Deploying KANIFLIX to Vercel with GitHub

This guide takes the project from your computer to a live website. Vercel builds the site for you, so you do not need to run a build on your own machine.

## What you need
- A GitHub account (https://github.com)
- A Vercel account (https://vercel.com). The free Hobby plan is enough. Sign up with "Continue with GitHub".
- Git installed on your computer
- Your TMDB "API Read Access Token" (TMDB website > Settings > API)

## How the project is set up
- Framework: Vite (React + TypeScript). `vercel.json` sets the framework to `vite` and the output folder to `dist`.
- Build command: `npm run build` (this runs `vite build`). Leave it at the default on Vercel.
- `api/tmdb.js` is a serverless function. Vercel finds the `api/` folder by itself. It reads the secret `TMDB_TOKEN`, so the token never reaches the browser.
- There is no database. Watch history and My List are saved in each visitor's own browser (localStorage).

## Step 1 - Create an empty repository on GitHub
1. On GitHub click **New repository**.
2. Pick a name, for example `kaniflix`. Choose Private or Public.
3. Do NOT tick "Add a README", ".gitignore" or "license". The repository must be empty.
4. Click **Create repository** and copy the repository address. It looks like `https://github.com/YOUR-NAME/kaniflix.git`.

## Step 2 - Push the code from your computer
Open PowerShell in the project folder and run the commands one by one.

```powershell
git init
git add .
git status
```

Read the `git status` list before you go on:
- `.env.local`, `node_modules` and `dist` must NOT be in the list. They are ignored on purpose.
- If you see them, stop and check that `.gitignore` is still in the project folder.

Then run:

```powershell
git ls-files .env.local
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/kaniflix.git
git push -u origin main
```

Notes:
- `git ls-files .env.local` must print nothing. If it prints `.env.local`, the token was added to git. Do not push. Fix it first.
- Messages about LF and CRLF line endings are harmless.
- If `git init` says "Reinitialized existing Git repository", that is fine.
- The first push may open a browser window to sign in to GitHub. GitHub no longer accepts your account password in the terminal. Use the browser sign-in or a personal access token.

## Step 3 - Import the repository into Vercel
1. Log in to Vercel and click **Add New... > Project**.
2. Under **Import Git Repository** click **Install** or **Adjust GitHub App Permissions**, and allow access to your `kaniflix` repository.
3. Click **Import** next to the repository.
4. On the configure screen check:
   - Framework Preset: **Vite**
   - Root Directory: `./`
   - Build Command: leave the default (`npm run build`)
   - Output Directory: `dist`
   - Install Command: leave the default

## Step 4 - Add the TMDB token (before you click Deploy)
1. On the same screen open **Environment Variables**.
2. Name: `TMDB_TOKEN`
3. Value: your TMDB read access token.
4. Leave Production, Preview and Development ticked.
5. Click **Add**, then **Deploy**.

Important: the name must be exactly `TMDB_TOKEN`, with NO `VITE_` in front. Anything starting with `VITE_` is put into the public website code, and the token has to stay private.

## Step 5 - Check the live site
Open the address Vercel gives you (for example `https://kaniflix.vercel.app`).
1. The Home page rows should fill with posters. If they stay empty, see Troubleshooting.
2. Open the browser tools (F12) > Network. Requests to `/api/tmdb` should show status 200.
3. Open a title and press Play. The vidly player should fill the page.
4. Watch about 30 seconds, press Exit and go Home. A Continue Watching card should appear.

## Updating the site later
Change files, then run:

```powershell
git add .
git commit -m "Describe your change"
git push
```

- Pushing to `main` updates the live site by itself.
- Pushing to another branch makes a separate preview address, so you can test first.
- To undo a bad update: Vercel > Deployments > open an older working deployment > **Promote to Production** (or Instant Rollback).

## Changing the TMDB token later
1. Vercel > your project > **Settings > Environment Variables** > edit `TMDB_TOKEN`.
2. Variables only apply to NEW deployments. Go to **Deployments**, open the latest one and click **Redeploy**.

## Custom domain
Vercel > your project > **Settings > Domains** > **Add**, then follow the DNS steps it shows.
Watch history and My List are stored per web address. A new domain starts empty. To move your data, use Export in the app's Settings page on the old address and Import on the new one.

## Troubleshooting
- **Rows are empty or titles do not load:** `TMDB_TOKEN` is missing, misspelled, or was added after the deploy. Fix it in Settings > Environment Variables, then Redeploy. For details open Vercel > Deployments > the deployment > Logs.
- **Build fails with a Node version message:** Vite 7 needs Node 20.19 or newer (or 22.12 or newer). In Vercel go to Settings > General > Node.js Version and choose 22.x, then Redeploy.
- **Build fails with another red error:** open the failed deployment, copy the red lines from the build log, and fix that file.
- **The build passes but the code has type errors:** `vite build` does not type-check. To check types, run `npx tsc --noEmit` on your computer.
- **Player is blank:** open F12 > Console and read the message. The `X-Frame-Options: DENY` header in `vercel.json` only stops other sites from embedding KANIFLIX. It does not block the vidly player.
- **Page refresh gives a 404:** this should not happen. The app uses `#/` addresses, so Vercel always serves the same page.
- **The token was pushed to GitHub by mistake:** create a new token on TMDB, put the new one in Vercel, and Redeploy. Deleting the file from GitHub later does not remove it from the history.