# Deploying (static site on a subdomain)

Recommended address: `closet.squad-up.mobile` (a subdomain, not a path on the main site).
Why: the app stores data in the browser (IndexedDB) and registers a service worker. A separate subdomain gives it its own origin, so it cannot collide with the SquadUp site.

The build is static (`npm run build` → `dist/`). No environment variables are needed. Without `VITE_SUPABASE_*` the app runs local-only (no login, no friends).
Never point it at the SquadUp Supabase project; accounts need their own project (see supabase/migrations).

## Netlify / Vercel / Cloudflare Pages
1. New project from the GitHub repo `bushaikha91/pickaside`, branch `claude/clothing-styling-app-0buoq9` (or main after merge).
2. Root directory: `wardrobe`. Build: `npm run build`. Output: `dist`. Node 22.
   (`netlify.toml` / `vercel.json` / `public/_headers` already carry this and the cache and security headers.)
3. Add the custom domain `closet.squad-up.mobile` in the host dashboard.
4. At the DNS provider for `squad-up.mobile` add the record the host shows, normally `CNAME closet → <project>.netlify.app` (or `cname.vercel-dns.com`).
5. HTTPS is issued automatically; the service worker and camera need HTTPS.

## Check after deploy
Open the URL on a phone, add a piece with a photo, reload, confirm it persists; "Add to Home Screen" gives the installed app.
Data lives per device and per browser: clearing site data deletes it. Use Summary → export for a manual backup.
