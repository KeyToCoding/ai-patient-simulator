# AI Clinical Patient Simulator

A bilingual, browser-based educational consultation simulator developed as part of AI & Healthcare research internship work at IIIT Naya Raipur. The application uses fictional patient cases and synthetic consultation data. It is for training and demonstration only; it is not a medical device, diagnostic tool, or source of medical advice.

## What is implemented

- 15 locally defined fictional patient cases with complaint and case-history details.
- A responsive patient-chart and consultation workspace with simulated vitals clearly identified as illustrative.
- Local mock responses that run without an API key or external AI request.
- Gemini Live mode is disabled by default and requires an explicit server-side opt-in as well as a server-configured API key.
- English, Devanagari Hindi, and Hinglish response handling, plus browser-native speech recognition and speech synthesis where supported.
- A six-area keyword-observation checklist and supportive-language markers. These are heuristic educational feedback, not validated clinical scores.
- A browser-generated JSON report download. Reports are not uploaded or persisted by this application.

## Technology

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS 4 and Lucide icons
- Google Gen AI JavaScript SDK (`@google/genai`)
- Browser SpeechRecognition and SpeechSynthesis APIs where available

## Run locally

Use Node.js 22 or later. Install and start the application:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local Mock mode is selected by default and requires no API key. Select a fictional case, use the consultation chat, and complete the session to view educational feedback or download its JSON report.

### Optional Gemini Live mode

Live mode is disabled unless the server has `GEMINI_LIVE_ENABLED` set to the exact string `true`. It also requires `GEMINI_API_KEY` in the server environment. The browser cannot enable live mode by itself, and the settings control remains disabled unless the server reports the opt-in. Mock mode remains the default and does not use Gemini.

Do not set the live-mode flag for an unauthenticated public deployment. The API has no authentication or distributed quota controls; enabling the flag can expose the server key to provider-cost abuse. For local private testing only, configure server variables in an untracked `.env.local` file. Never use a `NEXT_PUBLIC_` variable, enter a key in browser storage, or commit a key.

When enabled, live mode sends consultation text and selected fictional case facts to Google's Gemini service, and provider usage may incur charges. This repository's tests use injected fake providers; no live provider call is needed to run tests or the mock simulator.

## Validation commands

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
npm audit
```

See [docs/TEST_RESULTS.md](./docs/TEST_RESULTS.md) for the latest recorded results and [docs/ARCHITECTURE_AND_FEATURES.md](./docs/ARCHITECTURE_AND_FEATURES.md) for the request/data flow.

## Screenshots

Current desktop and mobile previews were captured during the local implementation review and are included with the completion handoff. No screenshot binaries are committed; older images under `screenshot/` may not reflect the current interface.

## Privacy and educational use

- Do not enter real patient information or other sensitive data.
- Browser consultation state is in memory; selected case, voice preference, and mock/voice settings may be stored in `localStorage`.
- The legacy browser API-key value is removed when the application loads. API keys are not collected by the UI.
- Mock mode does not contact Gemini. Live mode is server-disabled unless `GEMINI_LIVE_ENABLED=true` and transmits conversation content using the server-only `GEMINI_API_KEY`.
- JSON export is generated in the browser and downloaded locally. There is no session database or online persistence.
- The public chat endpoint has request-size and shape validation, but no authentication or distributed rate limiting. Do not treat the current application as production-ready for untrusted public use.

Review [docs/SECURITY_REVIEW.md](./docs/SECURITY_REVIEW.md), [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md), and [docs/DEPLOYMENT_READINESS.md](./docs/DEPLOYMENT_READINESS.md) before considering any deployment.

## Attribution

Developed by Kartikey as part of AI & Healthcare research internship work at IIIT Naya Raipur.
