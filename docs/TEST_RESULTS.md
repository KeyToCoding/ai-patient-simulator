# Test Results

**Verification date:** 2026-11-29
**Environment:** Windows, Node.js 22.14.0, npm 11.1.0
**Mode:** Local mock and injected test doubles only; no live Gemini request or credential use.

## Final automated checks

| Command | Result |
|---|---|
| `npm ci` | Passed from lockfile after stopping the local Next.js server. The first retry while that server held the SWC binary failed with Windows `EPERM`; the clean retry succeeded. npm emitted a deprecation warning for transitive `node-domexception@1.0.0`; 0 vulnerabilities reported. |
| `npm test` | Passed: 16 tests, 0 failures, 0 skipped. |
| `npm run lint` | Passed with no warnings or errors. |
| `npx tsc --noEmit` | Passed. |
| `npm run build` | Passed on Next.js 16.4.6; generated `/`, `/_not-found`, and dynamic `/api/chat`. |
| `npm audit` | Passed; 0 known vulnerabilities. |
| `git diff --check` | Passed. |

Focused tests cover:

- Mock mode remains local even if a server key is present.
- Live mode requires the exact server opt-in value `GEMINI_LIVE_ENABLED=true`.
- A live POST with the server opt-in disabled is rejected before API-key lookup or provider processing.
- Explicit live mode uses only injected fake providers; model fallback occurs only for unavailable-model failures.
- Rate-limit errors are not retried or returned with provider details; mock abort behavior remains covered.
- Canonical patient lookup, request-size limits, invalid patient rejection, and missing-credential errors.
- English, Hinglish, and Devanagari language handling; mock answers do not invent undocumented symptoms.
- Assessment observes doctor-authored messages only; JSON report metadata and timestamp-distinct export filenames.

## Local production-browser checks

- Production server: `/` returned HTTP 200. `GET /api/chat` returned `liveModeEnabled: false`. A synthetic live POST returned HTTP 503 with `live_mode_disabled`; no key lookup or provider call occurred.
- A local mock consultation completed with multiple English and Hindi messages. The mock responder avoided claiming the unrecorded cough or fever was part of the selected case.
- Live mode appeared disabled in settings, with the server-disabled explanation visible.
- At viewport widths 360, 390, 768, 1024, and 1440 CSS pixels, `document.documentElement.scrollWidth` and `document.body.scrollWidth` matched the viewport width.
- The browser exposed SpeechRecognition and SpeechSynthesis APIs and listed five voices. Microphone permission was denied in this browser; selecting the microphone showed “Microphone permission was denied. You can continue by typing.” Text entry remained available. No physical microphone capture or audible TTS playback was verified.
- The UI created a JSON download. The browser tool did not surface a Playwright download event, but a local file appeared in Downloads and was independently parsed and validated. It contains the canonical fictional Aarav Sharma case, 6 transcript messages (3 doctor, 3 mock patient), response-mode markers, and the six-criterion `keyword-observation-v1` assessment. Its SHA-256 is recorded in the external package manifest.
- During this check the old date-only filename collided with an existing same-named Downloads report and replaced it. The newly generated report was copied to the external deliverables folder. No further Downloads write or recovery attempt was made. Export filenames now include a UTC timestamp; the filename behavior has an automated regression test.
- No chargeable/live provider call was made.

## Runtime and release gaps

- Installed engines declare Node.js `>=20.9.0` for Next.js 16.4.6 and `>=22.0.0` for `@google/genai` 3.6.1; local Node.js 22.14.0 satisfies both. Netlify's actual runtime is unverified.
- The public Netlify source commit, build settings, environment configuration, and production behavior were not inspected.
- Physical voice hardware, actual microphone capture, and audible TTS playback remain unverified. The browser's denied permission is an environment limitation, not a passed audio-capture test.
- The API still has no authentication or distributed quota controls. Keep the live opt-in unset on public hosting.

The earlier Phase 0 baseline passed lint, TypeScript, and build but had no automated suite and reported six production dependency advisories. Current audit output is time-sensitive and must be rerun before a release.
