# AI Clinical Patient Simulator

A bilingual, browser-based educational consultation simulator developed as part of AI & Healthcare research internship work at IIIT Naya Raipur. The application uses fictional patient cases and synthetic consultation data. It is for training and demonstration only; it is not a medical device, diagnostic tool, or source of medical advice.

## What is implemented

- 15 locally defined fictional patient cases with complaint and case-history details.
- A responsive patient-chart and consultation workspace with simulated vitals clearly identified as illustrative.
- Local mock responses that run without an API key or external AI request.
- Personal Gemini BYOK from Settings; the browser sends the key directly to Google and activates the mode only after receiving generated patient text.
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

Open [http://localhost:3000](http://localhost:3000). Local Mock mode is selected by default and requires no API key. To use your own Gemini project, open **Settings**, enter your key, and select **Connect and test Gemini**. The personal key is never sent to this application's server or saved in browser storage. No server API key or `.env.local` file is needed for BYOK. [.env.example](./.env.example) keeps the shared server-side pilot disabled.

### Optional Gemini Live mode

Live mode is disabled unless the server has `GEMINI_LIVE_ENABLED` set to the exact string `true`. It also requires `GEMINI_API_KEY` in the server environment. The browser cannot enable shared server credentials by itself, and the settings control remains disabled unless the server reports the opt-in. Mock mode remains the default and does not use Gemini.

The live pilot also requires a private invitation and an atomic Redis quota. Configure server-only `PILOT_INVITE_SHA256` (the lowercase SHA-256 hex digest of a random 32–128 character base64url invitation), `UPSTASH_REDIS_REST_URL` (HTTPS), and `UPSTASH_REDIS_REST_TOKEN`. Use a dedicated persistent, non-evicting Redis database. Keep all secrets out of source and browser storage. The tester enters the invitation in Settings; it stays in tab memory. Never enter the Gemini key there.

Each provider attempt, including a fallback, must reserve quota. The shared pilot allows six attempts per minute and sixty lifetime attempts across all instances. Expired or deleted counter data would invalidate that budget. Use a free-tier-only provider project for a zero-spend trial and keep live disabled until the trial is approved. This single-invitation pilot is intended for a private evaluator.

When enabled, live mode sends consultation text and selected fictional case facts to Google's Gemini service, and provider usage may incur charges. This repository's tests use injected fake providers; no live provider call is needed to run tests or the mock simulator.

### Personal Gemini key (BYOK)

On mobile or desktop, open Settings, enter your own key in the masked personal-key field and select **Connect and test Gemini**. Google receives one fictional opening question for the selected case. Settings displays its generated reply and activates Personal Gemini only after a successful response. The key never passes through the site's API or browser storage. A non-secret attempt count is kept in `sessionStorage` for this tab across reloads; it does not track usage across tabs, origins, or your Google project. Reload the tab, remove the connected key, or apply demo mode to clear the key. Other tabs start in demo mode. Google receives the fictional case and conversation for inference. Your own Google project controls billing and quotas. Check your Google AI Studio project tier and usage before connecting; this app cannot verify free-tier eligibility or enforce a project-wide billing cap. Anyone who can inspect your running browser or install a privileged extension can access tab memory, so use only a trusted device.

## Validation commands

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
npm audit
```

See [docs/TEST_RESULTS.md](./docs/TEST_RESULTS.md) for the latest recorded results and [docs/ARCHITECTURE_AND_FEATURES.md](./docs/ARCHITECTURE_AND_FEATURES.md) for the request/data flow.

## Known limitations

- Gemini receives at most the 79 most recent consultation messages, further bounded by the request-size limit. The complete transcript remains in the current tab for the local report, but older turns may not be included in Gemini's context.
- The six-area checklist and supportive-language markers are keyword heuristics. They do not judge whether a question was clinically adequate, measure empathy, or establish diagnostic accuracy; they are not clinically validated.
- Speech recognition and playback depend on browser support, microphone permission, and installed system voices. Hardware input and audible output may vary by device.
- The personal-key attempt counter is scoped to one tab and is not a Google-project quota or billing limit. Check AI Studio usage and billing before connecting.
- Reports are downloaded locally. There is no MongoDB or other server-side session persistence.

## Screenshots

Current desktop and mobile previews were captured during the local implementation review and are included with the completion handoff. No screenshot binaries are committed; older images under `screenshot/` may not reflect the current interface.

## Privacy and educational use

- Do not enter real patient information or other sensitive data.
- Browser consultation state is in memory; selected case, voice preference, and mock/voice settings may be stored in `localStorage`.
- The legacy browser API-key value is removed when the application loads. Personal keys entered in Settings are held in tab memory and sent directly to Google.
- Mock mode does not contact Gemini. Live mode is server-disabled unless `GEMINI_LIVE_ENABLED=true` and transmits conversation content using the server-only `GEMINI_API_KEY`.
- JSON export is generated in the browser and downloaded locally. There is no session database or online persistence.
- Public demo access is independent of the invitation-only live pilot. Live errors are visible and the student may explicitly switch to demo mode.

Review [docs/SECURITY_REVIEW.md](./docs/SECURITY_REVIEW.md), [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md), and [docs/DEPLOYMENT_READINESS.md](./docs/DEPLOYMENT_READINESS.md) before considering any deployment.

## Attribution

Developed by Kartikey as part of AI & Healthcare research internship work at IIIT Naya Raipur.
