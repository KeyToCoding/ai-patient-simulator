# Local Restoration and Release Preparation Report

## Current status

The application functionality is accepted by the user. Personal Gemini conversations were manually verified by the user before this documentation phase. **No genuine Gemini requests were made for this work.**

- Local branch: `restoration/local-ai-patient`.
- Local application: <http://127.0.0.1:3994>.
- Personal Gemini integration, selected model configuration, prompts, and conversation behavior were not changed during this documentation work.
- The source subtree was unchanged by the documentation edits; its pre-documentation Git tree object is `5163a25b53a1f9bba2862e376b7a483b5f24b614`.
- No push, merge, production setting change, or deployment was performed.

The existing verified checkpoints and the original ZIP remain preserved. The pre-attribution backup branch `backup/restoration-local-ai-patient-pre-attribution-20261202-2329` remains available at `2ff911f73bcd3e1562438d3d2226ddd25aceca3c`. The prior full source digest before and after the authorized unpublished-attribution correction was `eece744832f098f5bc2f7176c631fa9eafed3603`.

## Original and current experience

| Area | Original project reference | Current local application |
|---|---|---|
| Branding and workspace | Clinical Simulation Suite with patient file and consultation layout | Original identity retained with responsive chart and chat panels |
| Patient scenarios | 15 clinical simulation cases | All 15 fictional cases remain in the local catalogue |
| Clinical chart | Patient history, medications, allergies, and simulated vital visualization | Patient-specific chart and illustrative vitals are retained and explicitly labeled as simulated |
| Language and voice | Bilingual consultation and browser speech controls | English, Hindi, and Hinglish text; browser speech recognition/playback and voice selection where supported |
| Consultation workflow | Session, patient, and feedback controls | Timer, patient switching, restart, completion review, transcript, and local report export |
| Feedback | Keyword-derived percentages labelled clinical accuracy and empathy | Original-style dashboard presentation with Interview Coverage and Supportive Communication Indicators, transparently labeled as educational heuristics |
| Persistence | Archived Atlas-save button assembled/logged a payload and delayed a success message; it did not persist to MongoDB | JSON report is downloaded locally; there is no database connection or external persistence |

Historical reference images are preserved at [bilingual consultation](./screenshots/original/fig_bilingual.png), [simulated vitals](./screenshots/original/fig_vitals.png), and [original feedback design](./screenshots/original/fig_scoring.png). Current previews include the [desktop workspace](./screenshots/current/clinical-workspace.png), [scripted bilingual consultation](./screenshots/current/scripted-bilingual-consultation.png), [empty-key Settings view](./screenshots/current/personal-gemini-settings.png), [educational feedback dashboard](./screenshots/current/feedback-dashboard.png), and [mobile patient chart](./screenshots/current/mobile-patient-chart.png).

The new screenshots were captured from the local application with browser requests restricted to `http://127.0.0.1:3994`. They contain fictional case information, an empty masked API-key field, and visibly labeled scripted responses. No external provider request was attempted or sent.

## Feedback and report limitations

The completion dashboard uses `keyword-observation-v1` and assesses doctor messages only:

- **Interview Coverage** is the percentage of six rubric criteria with at least one configured keyword match.
- **Supportive Communication Indicators** counts doctor messages with configured supportive-language markers.
- A checklist, observed strengths, practice prompts, transcript, and session details add review context.

These are educational indicators, not validated clinical accuracy, diagnostic correctness, actual empathy measurement, or patient-outcome measures. Keyword matches can miss paraphrases or produce false matches. The JSON report is assembled and downloaded by the browser; it is not uploaded or saved to MongoDB/Atlas or another database.

## Focused documentation verification

- The new Settings screenshot has a blank password-type key input; no connection test was performed.
- The scripted bilingual screenshot was generated in Local Mock mode and labels patient replies as mock.
- Browser network routing allowed only the local application origin. The run recorded no blocked external requests.
- The mobile chart screenshot shows the responsive patient chart and explicitly simulated vital values.
- Existing application tests, lint, TypeScript, and production build had passed during earlier restoration verification. They were not repeated for this documentation-only change.
- No Gemini generation was used to create the feedback or screenshots.

The report and screenshot files are documentation assets; application source and dependency manifests were not changed.

## Git authorship and published attribution

- Repository-local Git identity was verified against the `KeyToCoding` GitHub account before the authorized local correction. Global Git configuration was not changed.
- A recoverable backup branch was created before correcting the unpublished local history. The placeholder author/committer metadata in the unpublished `8b5e49e` line was corrected when rebasing the local work onto `origin/verification/mobile-byok-recovery` at `caf54102cfd06df979cd50a8e6f4dcb6925ae9a0`.
- Current restoration commits are `bcbd9f2d0f9814d46240655ea7d8a5d7eed22b8e` and `b407b30025fa0a84123f5be0e5bbd594c2425653`, followed by this documentation-only commit. The first corrected local commit retained its pre-existing Copilot co-author trailer; the second has no AI co-author trailer. No new trailer is added by this documentation work.
- GitHub currently associates published commits `7d30baf` and `8afd7b0` with `renoschubert`, although their raw author/committer email metadata uses a placeholder and each includes a Copilot co-author trailer. The available evidence does not establish whether this resulted from incorrect Git configuration or reflects a genuine contribution. Existing published attribution is preserved and must not be rewritten or force-pushed.
- The public contributors view previously showed both `KeyToCoding` and `renoschubert`. Future attribution after an approved PR merge is expected to recognize the verified Kartikey author identity on the corrected local commits; GitHub's eventual contributor display and Copilot co-author recognition are not verified until those commits are published and merged.
- Any published-attribution correction should first be discussed with the attributed contributor and, if a demonstrable GitHub account-mapping error remains, handled without rewriting published commit history. Do not remove legitimate contributor credit.

## Project history and ownership

The project originated in Kartikey Vishwakarma's AI and Healthcare research work at IIIT Naya Raipur. This is an author-provided project-history acknowledgement, not institutional endorsement, clinical validation, or a claim of published findings.

**Original author and maintainer: Kartikey Vishwakarma.** AI-assisted development does not change project ownership or maintainer attribution.

## Netlify mapping and proposed release

The existing [production site](https://aipatient.netlify.app) is connected to `KeyToCoding/ai-patient-simulator`. The current dashboard snapshot reports Next.js, base `/`, build command `npm run build`, publish directory `.next`, functions directory `netlify/functions`, and production branch `main`. PR deploy previews are enabled and untrusted previews require approval. No setting was changed; the local branch has not been deployed.

The public GitHub repository currently has no About description, website, or topics. Suggested metadata, not applied:

- **Description:** Bilingual AI clinical-patient simulator for practicing structured history taking with fictional cases, Gemini BYOK, browser speech, and transparent educational feedback.
- **Website:** `https://aipatient.netlify.app`
- **Topics:** `clinical-simulation`, `medical-education`, `ai-patient-simulator`, `bilingual`, `hinglish`, `gemini-api`, `nextjs`, `typescript`, `web-speech-api`.

After explicit approval, update PR #1 from the local branch, review GitHub checks and the Netlify deploy preview, and merge only after separate approval. The existing Git-connected workflow on `main` should then produce the production deployment. See [deployment readiness](./DEPLOYMENT_READINESS.md) for the exact proposed commands. No push, merge, or deployment has been run.
