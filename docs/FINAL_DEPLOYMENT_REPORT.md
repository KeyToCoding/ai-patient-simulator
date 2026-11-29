# Final Deployment Report

## Outcome

**AI Clinical Patient Simulator 2.0 was published successfully** to the existing Netlify site at [https://aipatient.netlify.app](https://aipatient.netlify.app). The existing site and URL were reused; no additional site was created.

## Verified project and safety configuration

| Check | Result |
| --- | --- |
| Netlify project | `aipatient` |
| Netlify project ID | `40f57b1f-9a9a-46e1-9e8e-356aebde395a` |
| Existing project URL | `https://aipatient.netlify.app` |
| Connected repository | `KeyToCoding/ai-patient-simulator` |
| Production branch | `main` |
| Previous production commit | `8f7befee219c93409287ee3c2d053f05bf1ec6b8` |
| Production `GEMINI_LIVE_ENABLED` | Unset in production context; live mode remains disabled by the server default |
| Production chat config endpoint | `GET /api/chat` returned HTTP 200 and `liveModeEnabled: false` |
| Production `NODE_VERSION` override | Unset |
| Netlify site Node version override | None reported by site build settings |
| Repository Node version files | No `.nvmrc` or `.node-version` |

With no Node version override, Netlify's documented build default is Node.js 24 ([Netlify available software](https://docs.netlify.com/build/configure-builds/available-software-at-build-time/)). This satisfies the `@google/genai` 3.6.1 requirement of Node.js `>=22.0.0` and Next.js 16.4.6 requirement of `>=20.9.0`. Local verification ran on Node.js 22.14.0.

Only the non-secret `GEMINI_LIVE_ENABLED` and `NODE_VERSION` settings were queried. No API key or other secret value was read or displayed. No live Gemini request was made.

## GitHub release

- Development branch: `improvement/clinical-simulator-v2`
- Application release commit: `8afd7b0bd4ffff5850ee99f9ec8fd94aa2783173`
- Previous production commit preserved as the release commit's parent: `8f7befee219c93409287ee3c2d053f05bf1ec6b8`
- `main` was verified at the previous commit immediately before integration.
- Changes were integrated with a fast-forward-only update and pushed without force.
- Remote `main` was verified at `8afd7b0bd4ffff5850ee99f9ec8fd94aa2783173` after the push.

## Netlify deployment

- Production deploy ID: `6b0c13856e61ee2c16caa308`
- Branch: `main`
- Commit: `8afd7b0bd4ffff5850ee99f9ec8fd94aa2783173`
- Netlify status: `ready`
- Published at: `2026-11-29T11:59:32.076Z`
- Public URL: [https://aipatient.netlify.app](https://aipatient.netlify.app)

The previous ready production deployment was ID `6b09911d76773b5846a390fa` for commit `8f7befee219c93409287ee3c2d053f05bf1ec6b8`.

## Local verification

| Check | Result |
| --- | --- |
| `npm ci` | Passed in the prior final package verification; 402 packages installed, 0 vulnerabilities. It emitted a `node-domexception@1.0.0` deprecation warning. |
| `npm test` | Passed: 16 tests, 0 failures |
| `npm run lint` | Passed |
| `npx tsc --noEmit` | Passed |
| `npm run build` | Passed with Next.js 16.4.6 |
| `npm audit` | Passed; 0 vulnerabilities |
| `git diff --check` | Passed |

## Production smoke tests

Smoke tests were performed on the public HTTPS URL after Netlify reported the release commit ready:

- The application loaded with the **Local mock** status visible.
- Patient chart and case directory loaded; switching from Jane Cohen to Aarav Sharma updated the active chart and consultation.
- The standard greeting and a follow-up question returned visibly labeled mock-patient responses.
- Hindi input produced a Hindi mock response; the Hindi microphone-language selection was reflected in the UI.
- The session timer advanced during the consultation.
- Completing the consultation opened the educational feedback dashboard with the selected fictional case, transcript, checklist, and non-clinical disclaimer.
- “Start new case” returned to the consultation workspace.
- The report-download button displayed “JSON report prepared for download. It was not uploaded or saved online.” The browser automation harness did not expose a download event, so an actual downloaded production file was **not independently inspected** in this smoke test. The local export and JSON contents had been verified in the prior package verification.
- At 360, 390, 768, 1024, and 1440 px, the tested production feedback view had no horizontal overflow. At 360 px, the consultation view retained visible patient tabs, message input, and microphone control.
- Production `GET /api/chat` returned `liveModeEnabled: false`.

Physical microphone capture and audible TTS remain device/browser-dependent and were not part of this production smoke test.

## Backup and rollback

The hash-verified pre-deployment backup remains at:

`C:\Users\karti\AppData\Local\AIClinicalSimulatorBackups\20261129-171307-release-gate`

Its source ZIP SHA-256 is `6621f78eb65c7147a25e6661bcfe7f6c4b80b8f6f7c82705eeba302817b8aee8`. Per-file hashes are recorded in `backup-manifest.json` in that directory.

Rollback reference: the prior production commit and deployment remain available:

- Commit: `8f7befee219c93409287ee3c2d053f05bf1ec6b8`
- Netlify deployment: `6b09911d76773b5846a390fa`

If rollback is needed, use the existing Netlify project's deploy restore for that prior deployment or revert the release commit with a new commit. Do not force-push. See [rollback instructions](./ROLLBACK_INSTRUCTIONS.md).

## Final status and limitations

The application release was confirmed live at the existing URL. No production settings were changed, public live Gemini remains disabled, and no real patient information or paid AI calls were used. The production download event could not be independently observed by the browser harness; physical voice hardware remains unverified.

The application release commit and its ready Netlify deployment are recorded above. This report was updated after that deployment as a documentation-only follow-up; it does not change application behavior.

## File-by-file change inventory

### Modified tracked files

- `README.md` — updated project, setup, feature, and safety documentation.
- `next.config.ts` — updated application configuration.
- `package.json` — updated scripts and project dependencies for the implementation and tests.
- `package-lock.json` — lockfile corresponding to `package.json`.
- `src/app/api/chat/route.ts` — request validation and fail-closed live-mode API behavior.
- `src/app/globals.css` — application visual system and responsive styling.
- `src/app/layout.tsx` — application shell metadata and layout.
- `src/app/page.tsx` — consultation dashboard and session workflow.
- `src/backend/chatService.ts` — consultation mode/provider orchestration and response handling.
- `src/backend/mockService.ts` — local mock consultation behavior.
- `src/frontend/components/ChatInterface.tsx` — chat, language, and speech controls.
- `src/frontend/components/FeedbackDashboard.tsx` — educational assessment, transcript, and JSON export UI.
- `src/frontend/components/PatientFile.tsx` — patient case and simulated-vitals presentation.
- `src/frontend/types.ts` — shared application types.

### Deleted tracked file

- `src/backend/logger.ts` — removed as part of the logging/privacy changes.

### Added source and test files

- `src/backend/assessment.ts` — educational heuristic assessment.
- `src/backend/chatValidation.ts` — chat request validation.
- `src/backend/language.ts` — language handling.
- `src/backend/sessionReport.ts` — structured session report/export data.
- `tests/application.test.ts` — regression tests for mock/live selection, validation, language, assessment, and export.

### Added documentation files

- `docs/ARCHITECTURE_AND_FEATURES.md`
- `docs/BASELINE_AUDIT.md`
- `docs/DEPLOYMENT_READINESS.md`
- `docs/FINAL_IMPLEMENTATION_REPORT.md`
- `docs/FINAL_PACKAGE_VERIFICATION.md`
- `docs/FINAL_DEPLOYMENT_REPORT.md` — this deployment record.
- `docs/KNOWN_LIMITATIONS.md`
- `docs/PHASE1_UI_UX_REPORT.md`
- `docs/ROLLBACK_INSTRUCTIONS.md`
- `docs/SECURITY_REVIEW.md`
- `docs/TEST_RESULTS.md`
