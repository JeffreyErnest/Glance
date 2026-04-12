# Manual test: AI audit flow

1. Set `GEMINI_API_KEY` in the environment for the audit service (PowerShell: `$env:GEMINI_API_KEY="..."`).
2. From the repo root, run `npm run dev` (starts the audit service on port 3001 and Next.js on 3000).
3. Open `http://localhost:3000`.
4. Paste a public URL (e.g. `https://example.com`), submit **Run audit**.
5. Confirm: loading state, then an all-AI-authored issue list; items tied to axe show `Axe: <rule id>` in the UI when the model sets `axeRuleId`, plus summary notes mentioning axe violation count.
6. Optional: unset `GEMINI_API_KEY`, restart the service, submit again — expect a clear configuration error from the API.

The UI calls same-origin `/api/audit`, handled by a Next.js route that proxies to the audit service (default `http://127.0.0.1:3001`) with a long timeout. Set `AUDIT_SERVICE_URL` / `AUDIT_PROXY_TIMEOUT_MS` if needed. Use `NEXT_PUBLIC_AUDIT_API_URL` only for a direct browser → API setup (cross-origin; CORS required).
