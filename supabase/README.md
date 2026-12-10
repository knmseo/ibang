# Supabase backend foundation — deployment notes
Project ref: cbmilwqzeugfhniqnpxv. Frontend stays on GitHub Pages.
This PR does not connect the live frontend or deploy anything.

1. Run the SQL migration in the project's SQL Editor, or apply through the authorized CLI.
2. Deploy the Edge Function named ai-pilot using the Dashboard editor or CLI. Keep JWT verification enabled and the pilot disabled initially.
3. OPENAI_API_KEY already configured by operator. Set OPENAI_MODEL to an available Structured Outputs model in the same OpenAI project. The model is deliberately not hardcoded.
4. For a synthetic-only pilot, create a normal test user in Supabase Auth and set AI_PILOT_USER_ID to its UUID and AI_PILOT_ENABLED=true. Do not enable public anonymous use. Call from a trusted test session with a real user access token (not the anon key) and JSON:
   {"consent":true,"synthetic":true,"groups":[{"id":"R012:0:3","messages":["오늘","학교에","갈게"]}]}
   Expected shape {"R012":["R012:0:3"]} (classification is model-dependent).
5. Disable AI_PILOT_ENABLED after the test. Do not send real conversation content in this pilot.

Limits: 20 requests per UTC day globally, 2 per test user, 30 groups per request, 24 KB body, 1200 output tokens. Calls reserve quota atomically before contacting OpenAI; failed calls consume quota. This is a call cap, not a currency cap. Pilot requires configured secrets and validated nonanonymous user UUID. Neither raw text nor model output is persisted in our database; store:false is not a guarantee of zero provider retention. The synthetic flag is an operator instruction, not proof of synthetic data.
Issuance table is groundwork only, protected by RLS and service-role privileges. No public issuance RPC or sharing route. Actual issuance must verify eligibility and generate secure pseudonymous keys server-side before writing. No user names or conversation excerpts stored there.
Public AI: separately implement consent, legal basis for third-party conversations, local redaction, minimal samples, model-specific 36 rule evaluators, abuse prevention, output validation, and fallback. Do not enable before that work is reviewed.
