# Deployment Readiness

**Status: Not approved for deployment.**

All changes are local on `improvement/clinical-simulator-v2`. No commit, push, merge, hosting change, or deployment was performed. The live Netlify application's source commit is still unknown.

## Verified locally

- `npm ci`, the 16-test suite, lint, TypeScript, dependency audit, production build, and `git diff --check` passed; exact output is in [TEST_RESULTS.md](./TEST_RESULTS.md).
- Installed runtime requirements are Next.js `>=20.9.0` and `@google/genai` `>=22.0.0`; local Node.js `22.14.0` satisfies both.
- A local production server returned HTTP 200 for `/`; `GET /api/chat` reported `liveModeEnabled: false`. A synthetic live-mode POST returned HTTP 503 with `live_mode_disabled` before key lookup or provider processing.
- A local mock consultation and Hindi message were exercised. Tests use injected providers only; no live provider call was made.
- The actual browser-downloaded JSON was parsed and checked for the canonical fictional case, six transcript messages, mock response markers, and six-area educational assessment.
- Responsive viewport checks at 360, 390, 768, 1024, and 1440 CSS pixels found no document/body horizontal overflow.
- Browser speech APIs were present, but microphone permission was denied in the browser environment. The UI surfaced the denial and retained text input; physical microphone capture and audible TTS playback remain unverified.
- No production environment variable, secret, Netlify setting, or live deployment was accessed or changed.

## Required before any future release proposal

1. Confirm the exact Git branch/commit used by the Netlify site and its build configuration.
2. Verify the hosting Node runtime supports `@google/genai`'s declared Node.js `>=22.0.0` requirement. The actual Netlify runtime is unknown.
3. Keep `GEMINI_LIVE_ENABLED` unset in public hosting. If private live use is later approved, add authentication or robust distributed rate/quota controls and cost limits before configuring the server key and flag.
4. Review provider data handling and document user consent/privacy expectations. Keep all test cases synthetic.
5. Run clean CI checks and `npm audit` on the exact release commit.
6. Manually verify mock mode and a permitted, budgeted live request in a non-production environment. No live request was made during this task.
7. Prepare a rollback plan with the site owner and verify no session/database data can be modified; this application currently has no persistence.
8. Obtain explicit user approval before any push, merge, production configuration change, or deployment.

## Rollback and change safety

The branch is based on `8f7befee219c93409287ee3c2d053f05bf1ec6b8`; the working tree remains uncommitted. A pre-correction source snapshot and the final ZIP/patch are stored outside the repository; see [FINAL_PACKAGE_VERIFICATION.md](./FINAL_PACKAGE_VERIFICATION.md) and [ROLLBACK_INSTRUCTIONS.md](./ROLLBACK_INSTRUCTIONS.md). No production data was accessed or changed. Do not deploy this branch merely because the local build passes.
