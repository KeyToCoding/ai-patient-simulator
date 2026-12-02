# Final local restoration report

## Outcome and isolation

The simulator was restored in the isolated worktree at `restoration-worktree`, on local branch `restoration/local-ai-patient`, based on `caf54102cfd06df979cd50a8e6f4dcb6925ae9a0` (`origin/verification/mobile-byok-recovery`). The restoration changes remain uncommitted and local. No production deployment, GitHub branch, pull request, or production setting was changed.

The original checkout, `Ai clinicalpatient enhanced`, remains clean on `main` at `7d30bafb5b436cbed51396efb2aabdf126cda796`; fetched `origin/main` is `feb0a9e4f647c3f7249a6ba1df4a110f664fdc13`, two commits ahead. The original archive, `Ai clinicalpatient enhanced.zip`, was preserved unchanged (SHA-256 `3D09690CA72DBB39335D3E5E70788EC55BA70993759D543787535463596DC87E`). Its embedded Git revision is `8f7befee`, but only 9 of its 47 non-secret source/configuration files match known Git revisions. The archive has no `.env` file and does not provide the personal-key workflow. It was therefore used for comparison, not as the restoration base.

A Git bundle of the original checkout and fetched refs was verified complete in `recovery-backups/before-restoration.bundle` (SHA-256 `15272CD5FE73F528DBF7352634278AAE8B1DE032B22CE937408E2AE164F7ADBF`). The original checkout, archive, and bundle are separate from the edited worktree.

## Continuation update — 2 December 2026

The local production server was restarted on port 3994 and verified with HTTP 200; `/api/chat` reports `liveModeEnabled=false`. Settings is open. The user confirmed the selected project is Free tier with billing disabled, reported zero remaining/unknown requests, and authorized zero requests. No provider test was attempted. Genuine generation and realistic AI conversations remain unverified until the user confirms a positive remaining budget and explicitly authorizes it.

Offline comparison confirmed `src/db/patients.ts` is byte-for-byte identical to the archived patient data (SHA-256 `404bf6effe7073f5cc0721aaa19463f44390c4a15bd8892e66a824917b4ecf6b`). The archived system prompt and current shared BYOK/server prompt retain the same patient identity, authoritative case facts, no-invented-facts rule, and resistance to instructions embedded in doctor messages. The current prompt adds language/register continuity, emotional tone, medication-purpose distinctions, compound questions, ambiguity handling, and in-character responses to reassurance and proposed care. Scripted mock behavior has changed and is not an exact reproduction of the archive; this does not establish genuine model quality.

The archived and current fallback orders contain the same four model IDs: `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, and `gemini-3.1-flash-lite`. Static code and injected-response tests cover selection and unavailable-model fallback; actual model access for the user's project is unverified.

The synthetic browser harness now blocks all unexpected external hosts, intercepts the Google API with fake responses, and disables service workers. Its Python syntax check passed; the browser scenario was deliberately not run because no provider requests were authorized. In the UI and README, the attempt counter is explicitly tab-scoped; it is not a project-wide quota.

## Restoration changes

- Personal Gemini mode stays browser-to-Google: the API key remains in tab memory and is sent only to Google's fixed HTTPS endpoint. It is not sent to this app's server or stored in browser storage. Shared server-side live mode remains disabled by default; `.env.example` sets `GEMINI_LIVE_ENABLED=false`.
- The BYOK attempt count is stored without the key in tab-scoped `sessionStorage`, survives reloads in that tab, and fails closed before a provider request if it cannot be read or saved. It is not a project-wide quota and does not coordinate across tabs or origins.
- Retry and model fallback share a bounded retry budget, with jitter for transient failures and safer provider-error reporting. Authentication, quota, malformed, blocked, and empty responses are surfaced rather than silently switching modes.
- The bounded request context now supports at least 30 completed exchanges followed by another doctor turn. The complete transcript remains available in memory for local reporting, but older turns may be outside the model's sent context.
- The local fallback order includes the configured Gemini model candidates. The original 15 fictional patient cases remain in the simulator.

## Verification

On the current restoration worktree:

| Check | Result |
|---|---|
| `npm test` | 58 passed, 0 failed |
| `npm run lint` | Passed |
| `npx tsc --noEmit` | Passed |
| `npm run build` | Passed |
| `git diff --check` | Passed |
| Dependency audit | Previously completed with zero reported vulnerabilities; dependency manifests were not changed for this restoration |
| Local UI | Settings opened; all 15 cases were present. In Scripted demo mode, the standard greeting produced Jane's fictional mock response, “I saw blood in my pee this morning.” |
| Shared server mode | Confirmed disabled; the local live route returns `503 live_mode_disabled` without calling a provider |

The local app is available at `http://127.0.0.1:3994`. Mock UI and injected-provider tests are not evidence of genuine Gemini output.

## Provider access and usage limits

No valid user Gemini key was used, and this restoration produced no genuine Gemini reply. One browser automation attempt intended to intercept Google traffic instead used a dummy invalid key; interception failed and the browser recorded a Google endpoint request ending in `net::ERR_ABORTED`. This was not a genuine generation or an authorized-key attempt, and no valid user credential was supplied. Because the request escaped the intended local interception, it is disclosed here; no further provider requests were made. Its provider-side receipt cannot be confirmed.

The historical verification document contains inconsistent attempt-count statements (including both a prior phone attempt and zero-of-60). The user's current Google AI Studio usage, billing status, and remaining authorized budget are therefore unknown. The local counter is only a same-tab guard, not proof of account-wide usage. **Do not connect a real key until the user privately confirms the correct Google project is free-tier/no-billing and reconciles its usage.**

## Recovery and run instructions

Continue work from the restoration worktree root; the original checkout remains untouched. Run `npm ci` if dependencies need restoring, then `npm run dev`. The default mode is local mock and requires no key. Do not copy credentials into source, `.env.example`, reports, or chat. No production rollback is needed because no production change was made.

## Continuation update — working Gemini report

The user reports that Personal Gemini is working with `gemini-3.5-flash-lite`; their manual Aarav Sharma conversation was natural Hinglish and retained context and medication history. This is user-reported live evidence, not a separately repeated request. No provider request was made by this continuation. The latest explicit test authorization remains zero; broader 15-case verification, long conversations, and language scenarios are pending an updated positive budget and explicit request limit.

A credential-free, source-only recovery checkpoint was created in `recovery-backups/gemini-working-source-20261202-2239.zip`. It contains 61 project files plus a manifest, excludes `.git`, dependencies/build output, and environment/credential files, passed a credential-pattern scan and ZIP integrity check, and has SHA-256 `de5e20a7835495fb65290088d6e1862718ca1c6abe80c2d380a853b91c905546`.

Comparison with the preserved archive found the patient data, `assessment.ts`, `FeedbackDashboard.tsx`, and `sessionReport.ts` byte-for-byte identical. The archived/current `keyword-observation-v1` rubric keeps six checklist areas and keyword-based supportive-language markers, but these only detect configured words in doctor messages; they do not measure clinical competence or actual empathy. The older baseline UI displayed percentages under “Clinical Accuracy” and exposed only four areas. The current dashboard instead shows observed/not-observed topics and explicitly disclaims diagnostic or clinical accuracy. There is no AI-assisted evaluator yet. Any future evaluator should be a separate, optional, explicitly initiated educational review with evidence and uncertainty—not a diagnosis—and must not alter patient replies or claim validation.

The report/export remains a browser-generated JSON download; no MongoDB/Mongoose client, URI, or persistence implementation was found in the archived application source or current project. Historical documentation describes the old Atlas save action as simulated, not persistent. Nothing was connected to external storage. Prior local browser records cover patient switching, a fresh session, JSON export, and simulated speech interactions; microphone hardware and audible speech quality remain unverified. These were not re-run to avoid disturbing the user's working Gemini session.

The standalone Python synthetic browser harness passed in an isolated Chrome context. Google calls were fulfilled by synthetic fixtures, unexpected external hosts were blocked by a catch-all route, service workers were disabled, and Chromium DNS rules prevented external host resolution while allowing the local app. The run did not use a real key or make a provider request. Python Playwright was installed in the user environment only; no project dependency manifest changed.
