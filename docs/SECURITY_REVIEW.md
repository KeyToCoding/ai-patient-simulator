# Security and Privacy Review

**Review date:** 2026-11-29
**Scope:** Local source and dependency review after implementation; no production access, penetration testing, live model calls, or real patient data.

## Controls implemented

- Browser code no longer collects or sends an API key. A legacy `gemini_api_key` local-storage value is removed at application startup.
- The route chooses a provider based on an explicit `mode`. Mock requests do not read `GEMINI_API_KEY`. Live requests are rejected before key lookup or provider processing unless `GEMINI_LIVE_ENABLED` is exactly `true`; the default is disabled.
- `GET /api/chat` reports only the boolean live-mode setting. The client keeps mock mode active and disables the Live settings control when the server does not opt in or the setting cannot be verified.
- The API validates JSON content type, request size, mode, patient ID, speaker, message text, and conversation bounds. Patient facts come from the server's canonical local case list, not client-supplied patient fields.
- The request body is capped at 64 KiB; the message list at 40 entries; each message at 4,000 characters; and total conversation text at 32,000 characters.
- Responses set `Cache-Control: no-store`; provider-facing errors are mapped to safe, user-oriented messages. Provider exceptions and credentials are not logged or returned.
- Transcript/profile logging was removed. Session data stays in client memory unless the user downloads a JSON report.
- `npm audit` reported zero known vulnerabilities after compatible dependency updates.

## Important residual risks

1. **Public unauthenticated API:** `/api/chat` has no authentication, per-user quota, or distributed rate limiter. Live mode is disabled by default, but an operator who sets `GEMINI_LIVE_ENABLED=true` on a public deployment can expose the configured key to automated provider-cost abuse. Keep the flag unset unless authentication, distributed quotas, and budget controls are in place.
2. **Live-provider data transfer:** explicit live mode sends consultation text and selected fictional case facts to Google's Gemini service. Provider data handling, retention, and account settings were not audited. Never enter real health information.
3. **Cancellation is best-effort:** client aborts and SDK timeout stop local waiting, but do not guarantee that upstream inference stops or avoids usage charges.
4. **Prompt injection cannot be eliminated by instructions:** conversation text is treated as untrusted and patient facts are fixed, but a model may still produce inconsistent or unsafe roleplay.
5. **No production verification:** deployment headers, Netlify configuration, production secrets, network controls, and source-to-live mapping were not inspected.
6. **No formal security test:** no penetration test, external scanner, dependency review beyond npm audit, or adversarial model evaluation was performed.

## Validation and logging

The API performs size and shape checks before provider work and returns generic internal errors for unexpected failures. It does not intentionally write consultation messages or API keys to application logs. Platform-level request logs and Google provider processing are outside the application's control and were not evaluated.

## Release guidance

Keep `GEMINI_LIVE_ENABLED` unset on an untrusted public deployment until authentication/abuse controls and provider-budget limits are designed and tested. Confirm applicable privacy obligations and obtain consent before transmitting any real or sensitive data. This source-level review is not a security certification.
