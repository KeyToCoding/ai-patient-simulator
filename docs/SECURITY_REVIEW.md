# Security and Privacy Notes

This is a source-level description of the current local application, not a penetration test, security certification, or review of Google's or Netlify's internal controls. No genuine Gemini request was made for this documentation work.

## Personal Gemini BYOK

- The API-key field is masked. `PersonalGeminiSession` holds the entered key in browser memory for the active tab; the key is not written to `localStorage` or `sessionStorage` and is not sent to this application's server.
- Personal Gemini requests use a fixed Google HTTPS origin and send the key in the `x-goog-api-key` request header. Browser credentials are omitted, redirects are rejected, the referrer is suppressed, and responses are not cached.
- The selected fictional case and bounded recent conversation are sent directly from the browser to Google. Use only synthetic training information and review the data-handling terms for the Google project.
- **Connect and test** performs actual text generation. It can consume project request budget and may try another configured model. Check project quota and billing settings before connecting.
- The local 60-attempt guard is scoped to the current tab. It is not a project-wide quota, a billing limit, or a cross-tab control.
- Provider errors are presented using user-oriented messages and a restricted set of safe status codes. The application does not silently replace a failed Personal Gemini response with a mock reply.

## Same-origin route and optional server mode

- `POST /api/chat` validates request shape, mode, patient ID, message bounds, and body size; patient facts are resolved from the local canonical catalogue.
- Scripted demo requests use the same-origin route and local response service. They do not read a Gemini key or contact Google.
- Server-key Gemini requests are rejected unless `GEMINI_LIVE_ENABLED` is exactly `true` and a server-side `GEMINI_API_KEY` is configured. This optional mode is separate from BYOK and disabled by default.
- The route does not provide authentication, a distributed per-user quota, or robust public abuse controls. Do not enable server-side live mode on a public host without approved access and quota controls.
- Provider errors, credentials, and transcript contents are not intentionally logged by the application. Platform-level logs and provider processing are outside the application's control.

## Browser data and reports

- Conversation state is held in the active browser session. Non-secret preferences may be stored locally.
- JSON reports are assembled in the browser and downloaded locally. There is no MongoDB/Atlas integration or server-side transcript persistence.
- Use only fictional cases. Do not enter real patient information or other sensitive data.
- Browser cancellation and timeout limit local waiting but cannot guarantee that upstream inference stops or avoids provider usage.

## Remaining risks and verification scope

- Gemini output can be inconsistent or unsafe for roleplay despite the patient prompt; it is not clinically validated.
- Provider availability, model access, API-key restrictions, quota, billing, and data retention depend on Google project/account settings.
- The optional server live route would expose provider usage to unauthenticated callers if enabled on a public host.
- No penetration test, clinical validation, formal accessibility audit, or adversarial model evaluation is claimed.
- The current Netlify repository mapping and build settings were inspected read-only and are summarized in [deployment readiness](./DEPLOYMENT_READINESS.md). Production settings were not changed; production secrets and deployment runtime behavior were not audited in this documentation work.

Keep the server live-mode flag unset for public hosting. Obtain separate approval before enabling external persistence, changing production settings, or making additional provider requests.
