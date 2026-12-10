# Store study data in Google Drive (free)

Frontend = any free static host (GitHub Pages / Netlify / Cloudflare Pages).
Storage  = a Google Apps Script web app that writes into **your** Drive.

## 1. Deploy the Drive backend (≈5 min)
1. Go to https://script.google.com → **New project**. Paste `drive-backend/Code.gs` over the default file.
2. **Project Settings → Script properties → Add**:
   - `ADMIN_PASSWORD` = a strong password (this is what researchers log in with)
   - `ADMIN_USER` = `Admin` (optional)
3. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** (participants have no Google login; admin endpoints still need the admin token)
4. Authorise the Drive permission prompt, then copy the **Web app URL** (ends in `/exec`).
5. Open that URL in a browser: you should see `{"ok":true,"service":"Transformation Lab storage",...}`.

A folder called **TransformationLab** appears in your Drive on first use:
`sessions/session_<pid>.json` (full data incl. gaze samples), `sessions/results_<pid>.txt`,
`index.json`, `problem_sets.json`, `study_config.json`.

## 2. Build the frontend against it
```bash
cp .env.example .env.production      # put your /exec URL in VITE_DRIVE_API_URL
npm run build                         # outputs dist/
```
Host `dist/` anywhere static. Webcam access needs **HTTPS** (GitHub Pages / Netlify provide it).

## 3. Updating the script later
Edit `Code.gs` → **Deploy → Manage deployments → ✏️ → Version: New version**. The URL stays the same.
(Just saving does NOT update the live web app.)

## Limits to know about
- Each call takes roughly 1–3 s (Apps Script cold start). Saves are fire-and-forget with retries, so participants don't wait.
- Consumer Google accounts have daily Apps Script quotas. A study with dozens of participants is far below them; hundreds of concurrent participants are not what this is for.
- Anyone who has the URL can *submit* a session (participants must be able to). Reading, listing, clearing and editing problem sets all require the admin token. Don't put real personal data in participant IDs.
- "Clear all sessions" moves files to Drive **Trash**, so it is recoverable for ~30 days.
- Changing the admin password: edit the script property; existing admin tokens remain valid up to 12 h.
