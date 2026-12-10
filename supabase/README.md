# Supabase backend — bounded AI pilot
Project: cbmilwqzeugfhniqnpxv. Frontend stays on GitHub Pages.
The operator verified a live v1 synthetic request (HTTP 200). The v2 function must be redeployed; public upload AI remains disabled.

1. Apply `migrations/20261211000100_backend_foundation.sql` via authorized SQL Editor or CLI.
2. Deploy Edge Function `ai-pilot` with JWT verification enabled.
3. Secrets: `OPENAI_API_KEY` (already set by operator), `OPENAI_MODEL` (available structured-output model), `AI_PILOT_USER_ID` (UUID of a nonanonymous Supabase Auth test account). Set `AI_PILOT_ENABLED=true` for synthetic testing only, false otherwise.
4. From the GitHub Pages origin, use a trusted test account's access token and public anon/publishable key. Do not share or persist the token. Example browser console (sample chat only):

```js
const worker=new Worker('analysis-worker.js?v=20261211-14a');
worker.onmessage=({data})=>console.log(data.aiStatus||data.stage||data.done||data.error);
worker.postMessage({key:'group',db:{serials:{},counter:0},aiPilot:{consent:true,synthetic:true,accessToken:'YOUR_TEST_USER_ACCESS_TOKEN',apikey:'YOUR_PUBLIC_ANON_KEY'}});
```

The worker uses a freshly generated synthetic sample, never an uploaded file. Default website analysis does not call AI. Authentication, rate limits (2 calls per user per UTC day; 20 global), request body cap and response ID validation apply. `store:false` is used, not a guarantee of zero provider retention. Do not send actual conversations before participant privacy/consent and deployment review.
The legacy v1 protocol has six positive-evidence adapters: R012, R028, R029, R031, R033, R055. Candidate selection is bounded, so absent evidence is unknown, not a negative judgment; all partially evaluated rules remain pending for full coverage. The model cannot supply award totals, fabricated IDs, or free-text output. The v2 protocol provides rule-specific evidence plans and local evaluators for all 36 existing AI rules, described below. The issuance table is groundwork only; no public issuance RPC or short links yet.

## v2: rule-by-rule synthetic testing

Replace the deployed ai-pilot source with the latest `supabase/functions/ai-pilot/index.ts` and deploy again. Existing SQL migration, secrets and test account remain unchanged. The original v1 request remains compatible.

The new API accepts `{version:2,rule:"R012",consent:true,synthetic:true,groups:[{id:"R012:0",rule:"R012",kind:"split",person:0,messages:["P0 @+0m: 오늘","P0 @+0m: 학교에","P0 @+0m: 갈게"]}]}`. Expected shape `{rule:"R012",decisions:[{id:"R012:0",label:"yes"}]}`. Labels: yes, no, na (not a valid opportunity), unknown (ambiguous). Exactly one label per submitted ID.

For testing a generated sample through the Worker, use:
```js
const worker=new Worker('analysis-worker.js?v=20261211-14a');
worker.onmessage=({data})=> {
  if(data.aiPage) console.log('Evidence page',data.aiPage);
  if(data.done) console.log('Result',data.snapshot?.result);
  if(data.error) console.error(data.error);
};
worker.postMessage({key:'group',db:{serials:{},counter:0},
  aiPilot:{consent:true,synthetic:true,rule:'R009',offset:0,limit:30,
    accessToken:'YOUR_TEST_USER_ACCESS_TOKEN',apikey:'YOUR_PUBLIC_ANON_KEY'}});
```
For additional pages, use `aiPage.nextOffset` and accumulate earlier `aiPage.decisions` into `aiPilot.priorDecisions` for the same sample and rule. Do not share credentials or use uploaded conversations. Current quota is still two API calls per test user per UTC day, 20 globally; full-year rule evaluation will require a separate cost/coverage design.

### Rule coverage limitations

- R017/R018/R019/R046/R047/R048/R053/R077/R104/R086/R111 currently support only 1:1 conversations, because the exports do not reliably identify a group's intended recipient. R111 also requires both participants eligible. Delay uses an observed 6-hour gap as a candidate, not a read receipt. Right-censored question windows and the unfinished last session are excluded.
- R009/R036/R058/R070/R090/R100 identify *possible* replies at adjacent sender changes within a session; the model must confirm attribution. Nonadjacent quoted/explicit reply metadata is not available. Rankings apply to those observed candidates, not all actual replies.
- R028/R029/R031/R033/R055 use keyword candidates; positive count rules are conservative (at most one event per participant/session for these rules); their full-coverage status remains pending. R059/R060/R087 retrieve repeated lexical anchors across dates, so they can miss paraphrases. R087 requires an explicit unresolved statement at last observed discussion, not silence; these are observed-evidence estimates. R104 only compares repeated exact normalized delayed-reply text and therefore misses paraphrased excuses.
- R073 checks first *recorded* token use and distinct reusers, not actual invention. R074 requires independently verified candidate IDs via `dictionaryVerified`; the model alone does not establish dictionary absence. There is no dictionary service or manual verification UI connected yet.
- Each plan is bounded at 5,000 candidates. Contexts longer than 12 messages or 180 characters per line are unavailable; they are not silently truncated. Ratio/rank evaluators with incomplete or ambiguous candidate coverage remain pending. The exact same room/rule is required for accumulated decisions. Raw evidence and decisions are not persisted in certificate snapshots.
- Default website analysis still runs locally. No private chat text is sent to OpenAI. This update does not add public AI, short sharing links or global issuance.

All 36 local evaluator paths have synthetic positive and missing-evidence fixtures. Live v2 model output, Deno deployment and classification accuracy are not yet verified.

## Private operator test page

After deploying the current `ai-pilot/index.ts`, open https://knmseo.github.io/ibang/ai-test.html. The page is unlinked, not a security boundary. The operator page uses a server-verified secret link instead of email/password login. The existing authenticated test-account API is still supported.

1. Keep `AI_PILOT_ENABLED=true` and the existing `AI_PILOT_USER_ID` during testing. Open the page without a fragment, enter the legacy public anon JWT (not the newer publishable key or any service-role key), and generate a link locally. Save the displayed SHA-256 digest as Edge Function secret `AI_TEST_LINK_SHA256`. Open and privately retain the generated link; the page removes its fragment from the address bar after reading it. No login is needed. To revoke access, delete or rotate the digest. Each valid link request uses the existing test-account quota; the anon JWT alone never grants access.
2. Load "AI 규칙 검증 샘플", select R029, and preview a candidate page (30 groups by default). Approve the exact displayed payload and send it. This is a synthetic fixture designed to provide sufficient positive evidence for R029 if the classifier agrees.
3. Open the existing certificate result page with the derived snapshot. The debug list also shows the AI evaluation, even when normal issuance quotas exclude that document.
4. For file testing only, set `AI_PRIVATE_UPLOAD_ENABLED=true` in Edge Function secrets. All participants must explicitly consent to the selected message snippets being transmitted to Supabase and OpenAI. Preview every request. Local replacement of names, phone numbers, emails and URLs is best-effort, not anonymization. Leave the flag unset/false for synthetic-only testing.
5. The server still permits two calls per test user per UTC day. The page caps attempts at two per load; the server enforces the actual daily limit. Additional pages can be accumulated for the selected rule in memory, but incomplete ratios and rankings remain pending.

No new SQL migration is needed. The private file mode changes the previously synthetic-only data boundary solely for explicitly consented operator tests. Public upload and normal analysis are unchanged. No credentials, candidate payloads or AI decision lists are saved by the test page. Disable both flags and remove the link digest when finished. Provider retention is governed by the applicable service configuration; `store:false` is not a zero-retention guarantee.
