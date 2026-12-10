# Supabase backend — bounded AI pilot
Project: cbmilwqzeugfhniqnpxv. Frontend stays on GitHub Pages.
This branch prepares deployment, not live deployment or public upload AI.

1. Apply `migrations/20261211000100_backend_foundation.sql` via authorized SQL Editor or CLI.
2. Deploy Edge Function `ai-pilot` with JWT verification enabled.
3. Secrets: `OPENAI_API_KEY` (already set by operator), `OPENAI_MODEL` (available structured-output model), `AI_PILOT_USER_ID` (UUID of a nonanonymous Supabase Auth test account). Set `AI_PILOT_ENABLED=true` for synthetic testing only, false otherwise.
4. From the GitHub Pages origin, use a trusted test account's access token and public anon/publishable key. Do not share or persist the token. Example browser console (sample chat only):

```js
const worker=new Worker('analysis-worker.js?v=20261211-13a');
worker.onmessage=({data})=>console.log(data.aiStatus||data.stage||data.done||data.error);
worker.postMessage({key:'group',db:{serials:{},counter:0},aiPilot:{consent:true,synthetic:true,accessToken:'YOUR_TEST_USER_ACCESS_TOKEN',apikey:'YOUR_PUBLIC_ANON_KEY'}});
```

The worker uses a freshly generated synthetic sample, never an uploaded file. Default website analysis does not call AI. Authentication, rate limits (2 calls per user per UTC day; 20 global), request body cap and response ID validation apply. `store:false` is used, not a guarantee of zero provider retention. Do not send actual conversations before participant privacy/consent and deployment review.
Six existing rules have a positive-evidence adapter: R012, R028, R029, R031, R033, R055. Candidate selection is bounded, so absent evidence is unknown, not a negative judgment; all partially evaluated rules remain pending for full coverage. The model cannot supply award totals, fabricated IDs, or free-text output. Remaining 30 AI rules need distinct evaluators. The issuance table is groundwork only; no public issuance RPC or short links yet.
