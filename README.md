# AZRAG Platform

Dashboard · Control interface · Adaptive sampling simulator, with accounts and a database.
Static frontend in `public/`, serverless API in `api/` (Vercel), Postgres (Neon) for storage.

## Folder layout (this exact layout matters!)
```
public/index.html   <- the website (this is what fixes the 404)
public/logo.jpg
api/*.js            <- backend (serverless functions)
db/schema.sql       <- optional, tables are auto-created
package.json
vercel.json
```

## Deploy
1. Create a GitHub repository and upload ALL files and folders, keeping the layout above
   (`index.html` must be inside `public/`, and `package.json` at the repo root).
2. On vercel.com: Add New > Project > import the repository.
   Framework Preset: **Other**. Leave Build Command empty. Output Directory: `public`.
3. Database: Vercel project > Storage > Create > **Neon (Postgres)** > connect to the project.
   This adds `DATABASE_URL` automatically. Tables are created on the first request.
4. Settings > Environment Variables: add `AUTH_SECRET` = a long random string.
5. Redeploy (Deployments > ... > Redeploy).

Without `DATABASE_URL` the site still works, but accounts and missions live in temporary
memory and are lost when the serverless function restarts.

## API
- `GET  /api/health`
- `POST /api/auth?action=register|login`  body `{name,email,password}` -> `{token,user}`
- `GET  /api/auth?action=me`
- `GET/POST/DELETE /api/missions` (Bearer token)
