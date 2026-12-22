# Supabase backend

Project: cbmilwqzeugfhniqnpxv. The site stays on GitHub Pages and analyses every chat on the device. The backend only stores encrypted short links and counts started uploads for ad reporting.

## Removing the AI pilot (once)

The repository no longer contains the `ai-pilot` or `scene-recap` Edge Functions, the operator issuance ledger, or their quota tables.

1. In the Supabase dashboard, delete the deployed Edge Functions `ai-pilot` and `scene-recap`.
2. Delete the secrets they used: `OPENAI_API_KEY`, `OPENAI_MODEL`, `AI_PILOT_USER_ID`, `AI_PILOT_ENABLED`, and any `SCENE_RECAP_*` and budget settings.
3. Apply `migrations/20261216000100_remove_ai_and_issuance_ledger.sql`. It drops the AI quota tables and functions and the unused `ibang_issuance` / `ibang_test_issuance` ledger, including their rows.

The earlier migrations stay in this folder as history; they are applied in order before the removal migration.

## Certificate short links

On a reviewed staging database, apply `20261211000300_certificate_links.sql` and deploy `certificate-links` with `--no-verify-jwt`. Keep the Edge Function's service role key in Supabase. Set `CERT_LINKS_ORIGIN` if the app uses an origin other than `https://thisbang.com`.

The Edge Function accepts ciphertext up to 2 KiB and uses random 128-bit codes. Only the browser has the AES-GCM key. It is part of the shared URL fragment and never submitted to Supabase. Treat the complete link as a private bearer capability.

## Ad placements and production measurement

Apply `20261211000700_analysis_economics.sql` followed by `20261215000200_analysis_ads_reporting.sql`. Deploy `analysis-start` with JWT verification enabled and set `ECONOMICS_METRICS_ENABLED=true`. The site calls the endpoint using the project's public `apikey`. The rate-limited endpoint accepts a random ID from `https://thisbang.com`, counts it once, and stores reporting dates. Demo rooms and repeat visits are not counted.

AdSense Auto ads stay off. The configured manual units are iBang | Stats Card 1, iBang | Stats Card 2, and iBang | Stats Bottom Banner. Each gets a single ad request per page visit when visible. AdSense site approval determines whether real ads are served.

Export `select date, uploads from public.ibang_ad_uploads_daily order by date;` as `uploads.csv` from the operator SQL Editor. In AdSense Reports, use the Google billing time zone (America/Los_Angeles) and USD with Day, Ad unit, Impressions, and Estimated earnings. Export the same full dates as `adsense.csv`. The report includes only the three iBang unit IDs or names.

```sh
node tools/ad-revenue-per-upload.js adsense.csv uploads.csv 2026-12-15 2026-12-21
```

This gives estimated publisher revenue per started upload and per 1,000 uploads.

Run `node tools/unit-economics.js report.json` with the sums for that period and other variable costs in USD.

```json
{
  "productionAnalyses": 1000,
  "placements": [
    {"placement": "stats cards", "paidImpressions": 3400, "publisherNetUsd": "6.65"},
    {"placement": "bottom banner", "paidImpressions": 800, "publisherNetUsd": "1.30"}
  ],
  "otherVariableUsd": "1.50"
}
```

## Team dashboard (thisbang.com/team/)

Shows unique users (a random per-browser `ibang-device` ID), how many times each one analysed, and ad views counted by the site. No chat, names, or room data.

Order matters: the old `analysis-start` rejects the new fields, so turn the client on last.

1. SQL Editor: run `migrations/20261222000100_team_dashboard.sql`.
2. Deploy both functions with the same JWT setting as before: `supabase functions deploy analysis-start` and `supabase functions deploy team-dashboard`.
3. Set the team password (8+ characters): `supabase secrets set TEAM_DASHBOARD_PASSWORD=...`. Change it the same way; share it only with the team.
4. In `assets/js/core/config.js` set `measureDevices: true`, run `python3 tools/stamp.py`, and merge.
5. Open `https://thisbang.com/team/` and enter the password. `?demo` shows fake numbers without the server.

Password attempts are limited to 30 per minute in the database. Uploads before step 4 have no device ID and appear only in the upload count.

### Dashboard 2: funnel, sources, sharing

Run `migrations/20261222000200_team_events.sql`, then redeploy `analysis-start` (it now also accepts `{ev, prop?, prop2?, device?}`). `team-dashboard` is unchanged. Until both are done the site's event pings get a 400 and are dropped; uploads and ad views keep counting.

### Team devices

Run `migrations/20261222000300_team_devices.sql` and redeploy `team-dashboard`. Any browser that opens the dashboard with the password is marked as a team device and removed from every number, including past rows.
