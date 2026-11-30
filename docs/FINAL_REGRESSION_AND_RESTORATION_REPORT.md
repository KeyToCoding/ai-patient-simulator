# Patient conversation restoration

30 November 2026 · AI Clinical Patient Simulator · [Existing production site](https://aipatient.netlify.app)

## Release decision

Applied a targeted restoration to the default public mock mode. The verified application commit is `785b13050fcb094f860e8a57d608262c20e0ef8b`. Netlify's published deployment record identified that exact commit at deploy `6b0d8435f9a4e166496d009c`, ready at 14:12:45 UTC. This report follows the application as a documentation-only change.

| Reference | Git commit | Netlify deployment |
|---|---|---|
| Earlier simulator | `8f7befee219c93409287ee3c2d053f05bf1ec6b8` | `6b09911d76773b5846a390fa` |
| Updated application release | `8afd7b0bd4ffff5850ee99f9ec8fd94aa2783173` | `6b0c13856e61ee2c16caa308` |
| Actual main and published site before restoration | `7d30bafb5b436cbed51396efb2aabdf126cda796` | `6b0c14dc88e34d06db89c360` |
| Restored application | `785b13050fcb094f860e8a57d608262c20e0ef8b` | `6b0d8435f9a4e166496d009c` |

## What caused the regression

The public endpoint reported `liveModeEnabled: false`. An explicit public mock request for Jane asking “Are you in pain?” returned `isMock: true` and quoted the chart heading “Visible Hematuria (Painless blood in urine).” The same input produced the same response in the reconstructed release. Gemini's prompt and model selection do not execute on this path.

1. The release replaced several earlier first-person mock templates with chart-sentence extraction. A match could select clinical headings, copy a third-person history, or include unrelated findings. A Hindi or Roman-Hindi prefix still left the clinical text in English.
2. The mock received the last question, name, complaint, and history. It lacked the earlier exchange and the separate medication and allergy fields. A greeting also took precedence over the standard greeting button's actual interview question.
3. Neither historical mock reliably handled timing, triggers or negation. The older code matched “pain” inside “painless” and “fever” inside “no fever.” A wholesale rollback would reintroduce contradictions, client key handling, transcript logging and an API accepting client-supplied case data.
4. The release test suite checked mode isolation, request safety and report structure. One assertion required “case details” and another required “not in my case information.” All 16 baseline tests passed when run on the existing application despite the confirmed failure.

The earlier prompt gave more explicit ordinary-patient style guidance. The updated prompt retained case constraints and language instructions. There is no retained provider trace establishing which engine produced every conversation remembered from the earlier deployment. The causal finding above applies to the reproducible public regression.

## Original features and verification

| Feature | Evidence and outcome |
|---|---|
| Case directory and patient histories | All 15 canonical records are identical across the earlier and updated revisions. Each corrected opening was checked against a case-specific expectation. Age, region, gender, medications, allergies and teaching material stay in the canonical directory. |
| Multilingual consultation | All 15 were interviewed in English, Devanagari and Roman Hindi. Corrected answers use short first-person paraphrases. The mock supports selected case facts and interview patterns. It cannot interpret arbitrary conversation. |
| Context and reset | The live path already sends the transcript. The corrected mock can use the previous topic for a short follow-up, and can select an additional unshared fact. A browser interview switched from Jane to Aarav without carrying over Jane's messages. Starting a new case returned to the empty consultation. |
| Gemini | Original fallback IDs were gemini-2.5-flash, gemini-2.0-flash, gemini-flash-latest and gemini-pro-latest. The release changed them to gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite and gemini-3.1-flash-lite. Injected-provider tests verified explicit mode selection, ordered model-unavailable fallback, and sanitized rate-limit handling. Real provider availability and dialogue quality remain unverified. |
| Six educational criteria and empathy | The original UI computed percentage scores from keywords for onset, pain, history, smoking/lifestyle, fever and weight/diet, with separate empathy markers. The updated assessment retains the six topics and shows observed interview topics and supportive-language markers. Tests checked doctor-only scoring, all six topics and report contents. This is heuristic feedback, without clinical validation of grading accuracy. |
| Reports and persistence | The original save action built a MongoDB-shaped object, logged it and delayed the UI. The source contains no database write. The release implemented a JSON download. Browser verification inspected an actual report with four correctly attributed turns, the correct patient, six criteria, an onset observation and mock provenance. No database migration is warranted by these revisions. |
| Speech and layout | Browser tests supplied a simulated Hindi recognition result, sent its transcript and checked the text and language passed to synthesis. The microphone and speech APIs depend on browser/device support. Physical microphone recognition, sound quality and pronunciation are unverified. Verified input visibility and horizontal fit at 360, 390, 768, 1024 and 1440 px. |

The source comparison used separate worktrees for both supplied historical SHAs, tracked implementation and security reports, prior release evidence, the project paper and historical screenshots. For example, the paper describes persistence, while the actual earlier save handler only logs a payload. The published Netlify record resolves the difference between the application release and the later documentation deployment.

## Changed files

| File | Change |
|---|---|
| src/backend/patientSpeech.ts | Patient-facing trilingual descriptions of documented symptoms, timings, triggers, negatives and selected history. Missing facts lead to uncertainty. |
| src/backend/mockService.ts | Selects topics and case details, handles short follow-ups, keeps unknown family history unknown, and avoids quoting the chart or dispensing advice. |
| src/backend/chatService.ts | Passes the transcript and canonical patient to the mock. Tightens the live ordinary-patient instruction. |
| src/backend/language.ts | Recognizes additional Roman-Hindi interview and timing words. |
| src/frontend/components/ChatInterface.tsx | Applies language detection to the default speech locale for Roman Hindi as well as Devanagari. |
| tests/application.test.ts | Keeps isolation and non-invention assertions, checking Jane's actual negative symptom and ordinary expression of uncertainty. |
| tests/patient-conversation.test.ts | Adds all-case multi-turn interviews and targeted checks for symptom clocks, location, negation, unknowns, triggers and mixed-language follow-ups. |
| package.json | Runs both test files with Node's test runner and the existing tsx loader. This avoids the tsx CLI IPC permission failure encountered here. Dependencies and lockfile did not change. |

The API route and validation still select a server-side case, enforce limits, reject disabled live mode and avoid key lookup in mock mode. The public route has no user authentication, per-user budget or distributed rate limit. Public live access stayed disabled. No credential, site setting or paid API call was used for provider verification.

## Verification results

| Check | Result |
|---|---|
| Locked installation | npm ci succeeded, 402 packages installed. A transitive node-domexception deprecation warning was emitted. |
| Baseline suite | 16/16 passed with Node and the installed tsx loader. The original tsx CLI entry point hit an environment IPC permission error. |
| Restored suite | npm test passed 36/36. The original 16 cases and 20 conversation regressions ran. |
| Static and build | npm run lint, TypeScript no-emit, npm run build and staged Git diff whitespace checks passed. Node 24.22.3, Next.js 16.4.6. |
| Dependencies | npm audit returned zero known vulnerabilities. |
| Comparative interviews | Same ordered 12 questions for each of 15 cases, run through each historical mock and the corrected mock. 180 responses per revision, 540 total. The table below selects observed rows. Regression assertions and a review of individual answers supplement this comparison. |
| Local production-build browser | Passed patient switch, restart, Hindi simulated voice input/output, real JSON download and contents, and five viewport widths. |

## Public verification after publication

Netlify named the candidate as its published commit. At the production hostname, GET /api/chat returned liveModeEnabled false. An independent HTTPS client sent three consecutive turns per patient (45 public responses). Every reply carried isMock true and matched the verified English opening, Devanagari timing reply and Roman-Hindi follow-up for that case. The public browser flow also passed the case-switch, restart, Hindi simulated recognition/playback, downloaded-report and viewport checks described above. No synthetic voice check establishes physical audio quality.

A scoped check of the earlier and corrected trees found no tracked environment/key files or literal Google API key, GitHub fine-grained token or private-key header matching the scanned patterns. The old credential handling and unbounded provider route still make full rollback unsuitable.

## Identical questions across revisions

The result column grades the corrected answer against the documented case and the question. Historical texts and corrected replies below were produced by running the corresponding code. All three columns use deterministic mock mode.

| Patient and question | Original response | Updated response | Corrected response | Result |
|---|---|---|---|---|
| Jane · Are you in pain? | Yes doctor, I am experiencing pain. It is quite uncomfortable. | Doctor, my case details say: "Visible Hematuria (Painless blood in urine)". | No, it didn't hurt at all. | Pass |
| Aarav · Hello, what brings you in? | Hello doctor. Thank you. My name is Aarav. I am rather nervous today. | Hello doctor. Thank you. My name is Aarav. | My chest suddenly started hurting. It feels really tight. | Pass |
| Arjun · Do you have a fever? | Yes doctor, I have been running a fever and feeling hot. | Doctor, my case details say: "Reports low-grade evening fever, night sweats, fatigue, and unexplained weight loss of 5 kg.". | I feel a little feverish in the evenings. | Pass |
| Rohan · कब से ऐसा हो रहा है? | मुझे इस बारे में ज़्यादा नहीं पता डॉक्टर। बस इस दिक्कत से डर लग रहा है। | मुझे इस बारे में केस जानकारी से ज़्यादा पता नहीं है डॉक्टर। | करीब दो हफ्ते से ऐसा है। | Pass |
| Sai · Are you in pain? | Yes doctor, I am experiencing pain. It is quite uncomfortable. | Doctor, my case details say: "No fever or pain during urination.". | It doesn't hurt when I pee. | Pass |
| Vikram · Where does it hurt? | Yes doctor, I am experiencing pain. It is quite uncomfortable. | Doctor, my case details say: "Sudden Severe Right Flank Pain radiating to Groin (कमर से पेट की तरफ आने वाला तेज दर्द)". | From my right side it runs down into my groin and testicle. | Pass |
| Ananya · Kab se aisa ho raha hai? | Mujhe is baare mein zyada nahi pata doctor. Bas is dikkat se darr lag raha hai. | Mujhe is baare mein case details se zyada pata nahi hai doctor. | Teen mahine se thakaan badh rahi hai. | Pass |
| Diya · What medicine do you take? | Here are my medical history details, doctor: Noticed dry mouth and drinking 5+ liters of water daily (polydipsia) for the past 6 weeks. Frequently urinates at night (polyuria). Lost 5 kg in 1 month despite having a good appetite. Feels persistently tired. | Here are my medical history details, doctor: Noticed dry mouth and drinking 5+ liters of water daily (polydipsia) for the past 6 weeks. Frequently urinates at night (polyuria). Lost 5 kg in 1 month despite having a good appetite. Feels persistently tired. | I take Lisinopril 5mg every day. | Pass |
| Priya · Do you have a fever? | Yes doctor, I have been running a fever and feeling hot. | Doctor, my case details say: "No fever, chills, vaginal discharge, or flank tenderness.". | I haven't had a fever. | Pass |
| Ishita · Where does it hurt? | No doctor, I am not experiencing any pain or burning sensations there. It is painless. | Doctor, this detail is not in my case information. | I'm not sure, doctor. | Pass |
| Meera · कब से ऐसा हो रहा है? | मुझे इस बारे में ज़्यादा नहीं पता डॉक्टर। बस इस दिक्कत से डर लग रहा है। | मुझे इस बारे में केस जानकारी से ज़्यादा पता नहीं है डॉक्टर। | पाँच साल से घुटनों में दर्द है। धीरे-धीरे बढ़ रहा है। | Pass |
| Aditya · Kab se aisa ho raha hai? | Mujhe is baare mein zyada nahi pata doctor. Bas is dikkat se darr lag raha hai. | Mujhe is baare mein case details se zyada pata nahi hai doctor. | Chhe mahine se saans ki taklif badh rahi hai. | Pass |
| Kavya · Khana khane ke baad dard badhta hai? | Haan doctor, mujhe dard ho raha hai. Yeh bohot taklif de raha hai. | Doctor, meri case details mein yeh likha hai: "Recurrent Right Upper Abdomen Pain post-meals (पेट के दाहिने ऊपरी भाग में दर्द और उल्टी जैसा लगना)". | Haan, khaaskar tala hua ya ghee wala khaana khaane ke baad. | Pass |
| Rahul · परिवार में किसी और को भी है? | मुझे इस बारे में ज़्यादा नहीं पता डॉक्टर। बस इस दिक्कत से डर लग रहा है। | मुझे इस बारे में केस जानकारी से ज़्यादा पता नहीं है डॉक्टर। | परिवार में किसी को है या नहीं, मुझे पता नहीं। | Pass |
| Sneha · Khana khane ke baad dard badhta hai? | Haan doctor, mujhe dard ho raha hai. Yeh bohot taklif de raha hai. | Doctor, meri case details mein yeh likha hai: "Epigastric Burning Pain and Acid Reflux (पेट के ऊपरी हिस्से में जलन और खट्टी डकारें)". | Khaane se thoda aaraam milta hai. Do teen ghante baad phir jalan hoti hai. | Pass |

## Recovery

The verified remote branch `backup/pre-conversation-restoration-20261130` points to the previous production SHA `7d30bafb5b436cbed51396efb2aabdf126cda796`. A local full-history Git bundle was also created and verified before implementation. To undo the conversation restoration while preserving history, revert application commit `785b13050fcb094f860e8a57d608262c20e0ef8b` on a review branch, rerun the tests corresponding to that revision and verify Netlify's resulting published commit. The earlier simulator SHA and deployment are historical references. Restoring that version directly would also restore the earlier security and accuracy defects.

## Remaining limits

The public simulator uses a finite set of case-grounded interview responses. Unrecognized wording and absent facts can produce uncertainty, repeated questions can receive the same answer, and compound questions may address only one topic. The release evidence does not establish equivalence to an open-ended Gemini interview, effectiveness for clinical training, or hardware voice quality. No real patient data was used.
