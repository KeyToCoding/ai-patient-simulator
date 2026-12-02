# Architecture and Implemented Features

## Request flow

1. `src/app/page.tsx` owns the current case, conversation, mode, timer, and client-side request state. It submits only the selected case ID, explicit mode, and message transcript.
2. `GET /api/chat` returns only whether the server has explicitly enabled live mode. `POST /api/chat` reads a bounded JSON request, validates it, and resolves the selected ID against `src/db/patients.ts`. Client-supplied case attributes are ignored.
3. Mock mode calls `src/backend/mockService.ts` locally and never reads the server Gemini key.
4. Live requests are rejected before key lookup unless `GEMINI_LIVE_ENABLED` is exactly `true`. When explicitly enabled, `src/backend/chatService.ts` uses the server-only `GEMINI_API_KEY` and `@google/genai` SDK. Model fallback is limited to unavailable-model errors; credentials, quota, timeout, and other failures are surfaced safely.
5. The client only appends a patient reply after the endpoint returns a valid response whose mock/live marker matches the selected mode. Duplicate in-flight sends are blocked; patient/mode changes abort the local request and invalidate stale responses.

## Feature inventory

| Feature | Implementation |
|---|---|
| Fictional case library | 15 local case records; no database case loading. |
| Simulated vitals | Illustrative UI values; not measured patient data. |
| Mock consultation | Local keyword/template responses with English, Hindi, and Hinglish detection. No model request. |
| Gemini Live mode | Disabled unless the server explicitly sets `GEMINI_LIVE_ENABLED=true`; then uses a server key and model fallbacks only when the selected model is unavailable. No live call is made by the test suite. |
| Speech input/output | Browser-native recognition and synthesis, where supported; text input remains usable. |
| Educational feedback | Interview Coverage is the share of six rubric areas with a configured keyword match; supportive-language indicators count matching doctor messages. English, Hindi, and Hinglish terms are heuristic observations, not validated clinical or empathy scores. |
| Session export | JSON report created in the browser and downloaded locally with a timestamped filename; there is no session database or persistence API. |
| Client settings | Mock/live choice, selected case, speech preference, and voice selection. Browser settings may use `localStorage`; no API key is stored there by the current UI. |

## Boundaries and privacy

No transcript logger, authentication system, database, or durable session history is implemented. In mock mode the browser sends the transcript only to the same-origin application API, which computes a local template response. If the server explicitly enables live mode, the server sends the transcript and case facts to Gemini. The downloaded report contains session transcript and should be treated as sensitive if users place real information in it; the application is intended for fictional data only.

The API validates request size and shape, but it does not provide authentication, durable authorization, or distributed abuse control. See [SECURITY_REVIEW.md](./SECURITY_REVIEW.md).
