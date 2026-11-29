# Phase 0 — Codebase and Deployment Baseline

**Audit date:** 2026-11-29
**Scope:** Baseline inspection only. No application source, dependency manifests, hosting settings, or secrets were changed.

## Repository and environment snapshot

- Repository: `KeyToCoding/ai-patient-simulator`
- Baseline commit: `8f7befee219c93409287ee3c2d053f05bf1ec6b8`
- Baseline commit subject/date: `docs: clarify project scope, showcase and local setup`, 2026-11-27
- Local working branch created from that commit: `improvement/clinical-simulator-v2`
- The remote repository exposed `main` at the same commit when inspected. No commits were pushed.
- Runtime used: Node.js `v22.14.0`, npm `11.1.0`, Windows.
- Framework: Next.js `16.2.6` App Router, React `19.2.4`, TypeScript, Tailwind CSS 4, Lucide icons, and `@google/generative-ai`.
- The existing UI is primarily implemented in one client page (`src/app/page.tsx`) with patient, chat, and feedback components under `src/frontend/components/`.
- The patient catalogue contains 15 hard-coded case records in `src/db/patients.ts`. Three existing screenshots are under `screenshot/`.
- No test files or test script were found. Available npm scripts are `dev`, `build`, `start`, and `lint`.
- No `.env*` files are present in the local project. `.gitignore` excludes them. The code reads `GEMINI_API_KEY`, but the README does not document it as an environment variable. There is no `netlify.toml` or checked-in deployment workflow/configuration.

## Existing feature inventory

| Area | Implemented behavior | Baseline classification |
|---|---|---|
| Dashboard | Header, active patient, elapsed timer, reset/settings controls, mobile chart/chat tabs, chart/list switcher | Implemented in the client UI; appearance and responsive behavior have not been independently tested at multiple viewport sizes |
| Patient cases | 15 hard-coded patient profiles with name, age, gender, region, complaint, history, medication, allergy, differentials, and guideline text; changing case clears the current conversation | Local case data; no database-backed case loading |
| Patient chart | Displays case information and simulated pulse, blood pressure, respiration, and temperature; vitals change randomly on a timer and are shown in a trend graph | Vitals are simulated, not measured; no case-specific vitals or source/validation metadata |
| Consultation | Doctor/patient message bubbles, timestamps, typing indicator, text input, standard greeting, completion action, and a POST to `/api/chat` | Text interaction is implemented; no automated chat tests |
| Mock patient | `getMockResponse` uses keyword/language heuristics and canned response templates; a short artificial delay is added | Local simulation, not model inference or clinical intelligence; responses can be generic or mismatched to a particular question |
| Gemini integration | Server route accepts an API key from the `x-api-key` header or `GEMINI_API_KEY`; service tries `gemini-2.5-flash`, then fallback model identifiers | Live provider path exists, but has not been called in this audit; no chargeable request was made |
| Mock/live selection | Settings expose mock and Gemini modes, and the browser stores mode/key preferences | **Mode selection is not enforced by the request path.** The page sends any stored API key even when mock mode is selected. If there is no browser key, it sends `MOCK_MODE_KEY`, so the UI also prevents a server environment key from being used through that path. The endpoint can use the environment key when called without that marker. |
| Language | The service and mock implementation use text heuristics to choose English, Devanagari Hindi, or Hinglish responses; microphone locales include `en-IN` and `hi-IN` | Implemented heuristics and prompts; language quality and consistency are not independently evaluated |
| Voice | Browser SpeechRecognition/webkitSpeechRecognition input, speech synthesis for patient replies, selectable browser voice, and a voice toggle | Browser-dependent functionality; permission, keyboard-only operation, cleanup, and cross-browser behavior were not tested |
| Feedback | Six English keyword checks are used for onset, pain, history, smoking, fever, and weight; empathy uses keyword counts. The dashboard displays percentage scores, checklist items, strengths, improvement text, and transcript | Heuristic educational feedback, not validated assessment. It is labelled “Clinical Accuracy” and presents percentages; only four of the six checklist items are displayed. Hindi/Hinglish matching is not implemented in the scoring checks. |
| Session history / save | Conversation is held in page state. “Save Session Logs” constructs a payload, prints it to the browser console, waits 1.5 seconds, then displays a saved confirmation | **No persistence operation occurs.** It does not upload to MongoDB or another storage system. There is no export/download action. |
| Client settings storage | API key, mock mode, voice toggle, selected patient index, and selected voice are stored in browser `localStorage` | Persistent browser storage; saved API key is available to client-side JavaScript |
| Server logging | The logger appends patient profile details, complaint, history, full conversation, and response text to `chat_debug.log` | Consultation content is written to a local server log when the live provider path runs; this is a privacy and deployment concern |
| API validation/errors | `POST /api/chat` requires a non-empty `messages` array and otherwise accepts patient fields from request JSON; catch path returns an error string and attempts model listing | Basic shape check only; input bounds/types and failure leakage have not been hardened or tested |
| Medical content | Cases include differential diagnoses and treatment/guideline text; README says patient cases and vitals are simulated and feedback is not clinically validated or medical advice | Educational/synthetic presentation; no clinical-content review or guideline provenance is documented in this repository |

## API contract observed

`POST /api/chat` accepts JSON containing `messages` and optional patient fields (`patientName`, `patientAge`, `patientGender`, `patientComplaint`, `patientHistory`, `patientRegion`). The route also reads `x-api-key`; absent that header, it can read `GEMINI_API_KEY`. A successful response contains the result from `processChatRequest`, including response text and a mock/live indicator. The existing browser caller supplies the patient profile and always sets `x-api-key` to either the saved browser key or `MOCK_MODE_KEY`.

This contract is documented here for compatibility during later work; it was not changed or exercised against a live provider during Phase 0.

## Live Netlify deployment mapping

- `https://aipatient.netlify.app` was reachable during inspection and returned HTTP 200 with Netlify and Next.js response headers.
- The rendered default patient content (Jane Cohen and the hematuria case) is consistent with the first patient record in the local repository.
- The observed response headers included an ETag, Netlify request ID, and Next.js prerender metadata, but no source commit SHA or branch identifier.
- The repository contains no Netlify site/deploy configuration or deployment metadata. Public site content matching a case is not sufficient to establish which source revision produced it.

**Conclusion:** the live site cannot be mapped to a known source commit from the available public response and repository evidence. The Netlify deploy record or site-owner build settings would be needed to confirm provenance. No production settings were accessed or changed.

## Baseline checks

| Command | Result |
|---|---|
| `npm ci` | Completed successfully from the lockfile. npm reported 17 dependency advisories in the complete dependency tree: 8 moderate, 8 high, and 1 critical. |
| `npm run lint` | Passed |
| `npx tsc --noEmit` | Passed |
| `npm run build` | Passed; Next.js generated `/`, `/_not-found`, and `/api/chat` |
| `npm audit --omit=dev` | Returned non-zero: 6 production dependency advisories (1 moderate, 4 high, 1 critical), including the currently pinned Next.js version. No `npm audit fix` was run. |
| Automated tests | Not available: no test script or test files found |

The local build emitted a workspace-root warning because Next.js detected `C:\Users\karti\package-lock.json` in addition to this repository's lockfile and inferred the parent directory as its root. The build still completed. This may be specific to the current machine and should be compared with clean CI/deployment output before changing project configuration.

## Prioritized implementation plan

1. **Phase 1 — UI/UX:** improve layout, accessibility, responsive behavior, and states within the existing page/components/styles. Preserve the 15 case records, chat/API contract, settings, and current behavior; avoid changing provider logic or scores in the visual pass.
2. **Phase 2 — Consultation reliability:** make mock/live mode selection explicit and safe, validate requests, prevent duplicate submissions, verify language and patient consistency, and test provider fallback/error handling without chargeable live calls.
3. **Phase 3 — Voice/accessibility:** verify browser support, permissions, recording state, voice selection, cancellation/cleanup, and keyboard use while retaining a text-only path.
4. **Phase 4 — Feedback quality:** specify and test the current six criteria, remove misleading clinical-accuracy implications, and compare any scoring change against synthetic consultations before replacing behavior.
5. **Phase 5 — Export/history:** replace the simulated save confirmation with a verified client-side structured export first. Design any real persistence separately; do not connect a production database without approval.
6. **Phase 6 — Security/privacy:** address client-side API-key storage, transcript logging, request limits/validation, and safe error reporting. Use synthetic data and do not expose secrets or consultation text in logs.
7. **Phases 7–8 — Verification and presentation:** add focused tests for the existing behavior and new changes, then update README/setup/limitations/screenshots based only on verified features.
8. **Phase 9 — Release readiness:** establish Netlify source mapping, compare deployment configuration, document rollback, and obtain explicit approval before any push, merge, production setting change, or deployment.

## Live-application safety

The local development branch is separate from `main`, and nothing has been pushed or deployed. A presentation-only Phase 1 can be kept low-risk by limiting work to UI components, styles, and accessible markup while preserving the API contract, patient data, mode/state behavior, and speech logic. It cannot affect the live site while it remains local. Because the Netlify branch/deploy mapping is unknown, even a future push could have deployment consequences; do not push or deploy until that mapping is confirmed and the user explicitly approves.

## Phase 0 outcome

Baseline inspection and local checks are complete. No Phase 1 UI work has started. The next step is to obtain approval before beginning Phase 1.
