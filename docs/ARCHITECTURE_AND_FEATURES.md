# Architecture and Implemented Features

This page describes the current local application. The diagrams separate the browser-to-Google Personal Gemini path from the same-origin scripted-demo route and the optional server-key path.

## Runtime data paths

1. `src/app/page.tsx` owns the active fictional patient, in-tab transcript, explicit mode, timer, and cancellation state.
2. **Personal Gemini (BYOK)** uses `src/frontend/byok.ts` to call Google's fixed HTTPS Gemini endpoint directly from the browser. The key is held by the browser-side `PersonalGeminiSession`; it is not sent to the Next.js route or stored in browser storage.
3. **Scripted demo** submits the explicit `mock` mode to the same-origin `POST /api/chat` route. The route validates the request and uses the local patient catalogue and `src/backend/mockService.ts`. It does not read a Gemini key or contact Google.
4. An optional **server-key Gemini** path is available only when `GEMINI_LIVE_ENABLED` is exactly `true` and a server-side `GEMINI_API_KEY` is configured. It is disabled by default and is distinct from Personal Gemini.
5. The client appends a patient response only when it is valid and its `isMock` marker matches the selected mode. A provider failure is shown to the user; it does not silently change a Gemini consultation into a scripted one.
6. `recentConversation` bounds the transcript sent for generation. The completion review computes its heuristic assessment locally from doctor messages; JSON report data is assembled and downloaded by the browser.

See the [system architecture](./SYSTEM_ARCHITECTURE.md) and [conversation sequence](./AI_CONVERSATION_FLOW.md).

## Feature inventory

| Feature | Implementation |
|---|---|
| Fictional case library | 15 local case records with patient-specific history, medications, allergies, and context. |
| Patient chart | Responsive chart, educational context, differential information, and illustrative vital displays. |
| Scripted demo | Local template/keyword responses. It works without a Gemini key and sends no provider request. |
| Personal Gemini | Browser-to-Google requests using the user's key in tab memory; successful non-empty generation is required to activate the mode. |
| Model fallback | Configured order: `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`. Eligible transient failures use a bounded shared retry budget; unavailable-model responses can advance to another model. Authentication, permission, and quota failures remain explicit. |
| Attempt guard | Up to 60 provider attempts per tab, counted in `sessionStorage`. This is a local tab-scoped guard, not a Google project quota, billing cap, or cross-tab limit. |
| Optional server Gemini | Separate server-key integration, disabled by default through `GEMINI_LIVE_ENABLED`; never uses the browser-entered BYOK key. |
| Speech input/output | Browser speech recognition and synthesis where available; English (India) and Hindi (India) input selections and language-aware voice preferences. |
| Consultation workflow | Timer, patient switching, restart, cancellation, retry of a saved doctor message, and completion review. |
| Educational feedback | `keyword-observation-v1`: six-criterion Interview Coverage plus Supportive Communication Indicators from doctor messages. It is not a validated clinical or empathy measure. |
| Report export | Browser-generated JSON with case, transcript, session details, and educational observations; download only, no database or server-side persistence. |

## Data and privacy boundaries

- The local case catalogue and simulated chart data are fictional. Vital-sign values are illustrative, not measurements.
- In Personal Gemini mode, the selected case context and bounded recent transcript go from the browser directly to Google. The API key is sent to Google's fixed endpoint and is not proxied through this application.
- In Scripted demo mode, the transcript goes only to the same-origin application route for a local scripted response.
- In the optional server Gemini mode, the application server sends validated case and conversation data to Google using its own configured key. Do not enable this on an untrusted public host without authentication and distributed quota controls.
- The application has no MongoDB/Atlas integration, session database, durable transcript storage, or upload endpoint for downloaded reports.
- Browser preferences may be stored locally. The Personal Gemini key is not stored in `localStorage` or `sessionStorage`.

Provider error messages are mapped to user-oriented text and a restricted set of safe status codes; raw provider response bodies and credentials are not displayed. Cancellation and timeouts bound local waiting but cannot guarantee that upstream provider work stops.
