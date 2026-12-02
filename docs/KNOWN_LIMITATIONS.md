# Known Limitations

## Clinical and educational scope

- The patient catalogue and vital displays are fictional/simulated. The application is not a clinical tool and must not be used for diagnosis, treatment, or patient care.
- Feedback is a keyword-observation heuristic. Interview Coverage counts rubric areas with a configured match in doctor messages; supportive-language indicators count matching messages. English, Hindi, and Hinglish terms can miss paraphrases or produce false matches. A match is not evidence that a topic was adequately assessed; the rubric does not measure empathy, diagnostic correctness, or outcomes.
- Language detection and canned mock replies use lightweight text heuristics. They may misunderstand wording, dialect, code-switching, or negation. Live model outputs are not clinically validated.
- Case histories and guideline text are existing project content, not independently reviewed or verified in this work.

## Provider and API

- Automated verification made no live Gemini request. A user's earlier Personal Gemini conversation is user-reported; this release work did not independently repeat it. Provider output is not clinically validated.
- Live mode requires both `GEMINI_LIVE_ENABLED=true` and a server-side `GEMINI_API_KEY`; the route rejects live requests before key lookup by default. Enabling live mode can incur provider costs.
- The API is unauthenticated and has no distributed rate limiting, per-user quota, or abuse controls. Keep the live-mode flag unset on public deployments.
- Client cancellation and SDK timeouts are best-effort; upstream work might continue.

## Voice, storage, and browser behavior

- Speech recognition and speech synthesis APIs were present in the local browser and five speech voices were listed. Microphone permission was denied; physical microphone capture and audible TTS playback were not verified.
- Text consultation remains the fallback when browser voice is unsupported or permission is denied.
- Session state is transient in browser memory. Settings may persist in local storage, but there is no backend session persistence.
- JSON export is local client-side download only; it is not an online backup. Filenames now include an export timestamp; exported transcripts should be treated as sensitive.
- No real patient/health data should be entered. Live conversation text is sent to Google Gemini only when the server flag and user mode selection both enable it.

## Release/process

- The local development branch has not been pushed or deployed.
- The public Netlify site's source commit and runtime/build settings have not been mapped.
- No production browser test, formal accessibility audit, penetration test, or paid provider integration test was performed. The browser tool did not surface a Playwright download event, but the resulting local file was present, parsed, and validated independently.
- `npm ci` emits a deprecation warning for transitive `node-domexception@1.0.0`; npm reports zero known vulnerabilities. Recheck before release.
