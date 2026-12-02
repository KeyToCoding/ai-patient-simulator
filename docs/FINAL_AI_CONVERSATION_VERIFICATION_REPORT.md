# AI conversation verification

**Historical release decision, 1 December 2026.** Private verification candidate. Production remains at `feb0a9e4f647c3f7249a6ba1df4a110f664fdc13`, ready Netlify deployment `6b0d855a04c27b611f97e354`. Genuine AI acceptance and deployment are pending. This report records source and behavioral evidence independently of live-model verification.

## Personal Gemini activation follow-up

Android testing showed a Scripted demo header and Mock patient labels. Those turns used the demo route. The previous Settings footer could discard a typed or pasted key when Apply Settings was pressed before validation. Its separate validation button listed models and never tested generation. A failure left demo available and the error disappeared when Settings closed. The phone transcript alone does not establish which control was pressed or which error Google returned.

Entering a key now changes the footer to Connect personal key. Both connection controls send a fictional opening question for the selected patient directly to Google's generation endpoint. Activation requires nonempty patient text. Settings displays the generated test reply and attempt count; the workspace displays the active model. A failed connection pauses new responses until reconnection or explicit demo selection. HTTP failures show status and allowlisted provider codes without provider payloads. The treatment-history instruction distinguishes regular medication from self-treatment for the current episode. Existing scripted responses were left alone.

Mobile browser verification uses intercepted Google responses and a dummy credential. A genuine response from the account owner's free-tier key remains necessary to accept this release. Earlier verification results below refer to their respective revisions.

## December 2 BYOK and interrupted consultations

Before this release the public Settings dialog only offered server-configured Gemini. The published deployment was `6b0d855a04c27b611f97e354` at `feb0a9e`. The personal-key input lived only on candidate `269a198`.

The frontend submitted the entire conversation to a validator limited to 40 messages, 32,000 characters and a 64 KiB request body. Question 21 in a normal alternating chat therefore failed, and repeated submission with the same history failed again. The site endpoint had no client deadline, while the UI committed the student's message only on success. These are reproducible causes of interruptions. There was no trace identifying the precise cause of any individual user's interruption.

The new Settings button has a visible label. Its first section accepts ordinary paste, masks the key, supports show/hide, validates Google model metadata, names the selected model and removes the key. Requests use the user's tab memory and the Google API header. The student can retry the saved turn, cancel, replace a key or explicitly switch to demo. The chat request sends recent history within the validator limits while the report retains the full in-tab consultation. Older turns may fall outside model context. The consultation deadline is 55 seconds, with 20 seconds per Google attempt. Missing models can fall back; explicit gateway failures use at most two backoff retries per model. Authentication failures, quota limits and ambiguous network failures do not trigger automatic retries.

Verification on the production build included 50 passing automated tests, lint, TypeScript, build, diff checks and a production dependency audit with zero reported vulnerabilities. A Chromium Pixel 7 emulation completed 22 demo exchanges per patient (330 replies). A separate intercepted Google flow checked clipboard paste, show/hide, invalid and replacement keys, model display, empty and interrupted replies, cancel, retry, duplicate suppression, switching patients while pending, removal, website request inspection and browser storage. Developer fixtures also exercised HTTP 401/403/429/500/503, unavailable models, timeout and multilingual history bounds. Physical Android keyboard and long-press UI are unverified.

No genuine provider attempt was made during these release checks. One previous phone connection attempt counts against the authorized 60; 59 remain before live acceptance. The screenshot recorded no patient reply. The user's paid-usage allowance is zero. An actual Google generation is still required to assess natural conversation. Shared access stays disabled. The backup branch and Netlify reference above allow restoration without resetting Git history.

Changes since the candidate are in `src/app/page.tsx`, `src/frontend/byok.ts`, `src/frontend/recentConversation.ts`, the `ChatInterface` and `PersonalKeySettings` components, and the three verification files `tests/byok.test.ts`, `tests/consultation-recovery.test.ts` and `tests/mobile-recovery.py`.

## Production failure and architecture

The five-turn public Aarav replay reproduced the student's failure exactly. Production selected the deterministic demo for every turn. The old intent matcher missed abbreviated Roman Hindi, chose English for mixed Hindi/English pain, interpreted the single word “treatment” as a request for diagnosis, and assigned “Okay” to clinical uncertainty. The prior 36-test suite never exercised that dialogue. No prompt change alone can affect a request routed to mock mode.

The original implementation could send the full conversation to Gemini if a browser-supplied or server key was available; it also supported mock replies. There is no evidence identifying the model responsible for each original historical interview. The subsequent release disabled unauthenticated shared-key inference by default, removed browser key storage, and kept a stateless server chat route with canonical patient validation. The last restoration improved chart-grounded demo phrasing while retaining a finite topic matcher.

The candidate retains an explicitly labeled demo, and adds two independent paths to genuine inference. Personal-key mode calls Google directly from the student's tab. Shared pilot mode calls Google from the server only after invitation and shared quota checks. Both use the same patient-specific system instruction and structured case facts, and pass the complete, bounded conversation. The prompt covers abbreviations, conversational intent, ambiguity, response language, emotional cues and compound questions. Google lists the configured text models gemini-3.8-flash and gemini-3.5-flash-lite. Account entitlement and response quality require actual provider tests. [Google model catalog](https://ai.google.dev/gemini-api/docs/models)

## Changes and evidence

- **Conversation.** src/backend/language.ts normalizes Roman-Hindi variants and preserves language across neutral acknowledgements. src/backend/mockService.ts handles ordinary speech acts, compound questions, recurrence, ambiguity and case-grounded follow-ups. src/backend/patientPrompt.ts shares the prompt and model order between the server and BYOK. src/backend/chatService.ts reserves each shared attempt and disables SDK retries.
- **Personal key.** src/frontend/byok.ts validates by listing model metadata, handles missing-model fallback and quota exhaustion, and excludes thought parts from output. src/frontend/components/PersonalKeySettings.tsx and src/app/page.tsx implement the masked field, status, removal and mode selection. Validation does not prove generation or free-tier-only status. Requests go to the fixed Google HTTPS origin, with a key header, no redirects, cookies or HTTP cache. Keys and transcripts never enter the site's API on this path. Tab memory is accessible to code and privileged extensions running on that device. The app provides no defense against an already compromised device.
- **Shared key.** src/backend/livePilot.ts and src/app/api/chat/route.ts keep the provider key server-side. The private pilot requires an invitation verified against a configured SHA-256 digest, a persistent non-evicting Redis store, a server enable flag and the Gemini key. The atomic reservation permits six attempts per minute and sixty lifetime attempts, shared across instances and tester sessions. The lifetime counter has no expiry. Store failures stop generation. No patient identifiers or conversation text enter the quota store. The system uses no shared chat history; each tab supplies its bounded transcript. Client history is untrusted. This is a single-invitation evaluator pilot, without individual user accounts.
- **Limits.** Each provider request has a 20-second timeout. Missing-model responses can try the next model; quota errors stop fallback. The personal-key counter covers validation and fallback attempts in the current tab; refreshing resets it. It cannot enforce a project-wide billing limit. An unbilled free-tier Google project is required for the authorized trial. No production configuration changed.
- **Tests and dependencies.** tests/application.test.ts, tests/patient-conversation.test.ts, tests/live-pilot.test.ts and tests/byok.test.ts exercise the relevant branches. README.md describes the two credential paths. package-lock.json updates the transitive cross-spawn dependency after the audit flagged its Windows batch-file handling.
- **Research features.** The 15 original case records are preserved. The six-topic interview checklist and separate empathy markers are implemented heuristics. Downloaded fictional JSON reports, patient switching, fresh-session behavior, simulated Hindi speech recognition/playback and five viewport sizes were verified in the preceding local browser flow. Microphone hardware and audible pronunciation remain unverified. The original Atlas save handler simulated a delay and logged a payload. Actual database persistence was never established in this repository. See [previous verified baseline](FINAL_REGRESSION_AND_RESTORATION_REPORT.md).

## Test results by mode

| Path | Observation |
|---|---|
| Existing public website | Verified earlier five-turn failure with explicit mock provenance. Published commit and deployment checked separately. |
| Candidate demo | 63 turns across 15 synthetic cases, including the exact five-turn Aarav sequence. Full final local HTTP transcripts below. |
| Candidate automated checks | 42 tests passed. Lint, TypeScript no-emit, production build and Git diff checks passed. Updated dependency audit returned zero known findings. |
| Shared quota | Against real local Redis, six of eighteen concurrent attempts succeeded in a fresh minute. At lifetime count 59, exactly one of eighteen succeeded. Tested failure responses and reservation before fallback using injected dependencies. Production Redis connectivity is unverified. |
| Mobile BYOK UI | At 390 px, used a synthetic key and intercepted Google transport. Verified masked input, connection status, successful response display, key removal and reload. The synthetic key appeared only in the two intercepted Google requests and never in site requests, localStorage or sessionStorage. |
| Genuine Gemini | **0 of 60 authorized attempts used; ₹0 spent by these tests.** No Gemini key or Google API key was configured in the accessible test environment. The private Netlify config API required authentication and the dashboard offered login. A production key's presence, ownership, billing association and entitlement could not be verified. No generated text from mocked providers is counted as genuine AI evidence. Live results for all 15 cases remain pending. |

## Identical production and candidate Aarav transcript

| Student | Published demo | Candidate demo |
|---|---|---|
| Hello Mr. Aarav, I'm your doctor today. What brings you in? | My chest suddenly started hurting. It feels really tight. | My chest suddenly started hurting. It feels really tight. |
| Ky hua hai aapko | Pakka nahi pata, doctor. | Achanak seene mein bahut dard hone laga. Jaise koi daba raha ho. |
| Heart mai v pain ho rha tha ky aapke | It feels like someone is squeezing my chest hard. | Lagta hai jaise koi seena zor se daba raha hai. |
| Okay mai aapki treatment start krta hu abhi | Mujhe nahi pata iski wajah kya hai, doctor. | Ji, theek hai doctor. |
| Okay | I'm not sure, doctor. | Ji, theek hai doctor. |

## Independent interview review

The initial candidate missed Arjun’s “What made you come today?”, omitted half of Rohan’s Hindi compound question, and treated Ishita’s family observation as a family-history question. The revised demo retrieved the relevant symptoms. After a cough-and-smoking question, Arjun now asks which topic a timing follow-up refers to. Repeated acknowledgements still sometimes produce the same sentence. These are observed improvements in a finite demo. Open-ended generalization and protection against LLM hallucinations are unverified until genuine outputs are reviewed.

## All 15 fictional interviews

Each row is an actual candidate demo exchange. All genuine Gemini interviews are pending.

### Aarav

| Student | Patient (mock) |
|---|---|
| Hello Mr. Aarav, I'm your doctor today. What brings you in? | My chest suddenly started hurting. It feels really tight. |
| Ky hua hai aapko | Achanak seene mein bahut dard hone laga. Jaise koi daba raha ho. |
| Heart mai v pain ho rha tha ky aapke | Lagta hai jaise koi seena zor se daba raha hai. |
| Okay mai aapki treatment start krta hu abhi | Ji, theek hai doctor. |
| Okay | Ji, theek hai doctor. |
| Dard kaha kaha ho rha? | Seene ke beech mein hai. Baaye haath tak jaata hai. |
| Aap tension mt lo. | Shukriya doctor, aapki baat sunkar achha laga. |

### Jane

| Student | Patient (mock) |
|---|---|
| Ky hua h apko? | Aaj subah mere peshab mein khoon dikha. |
| Pee karte waqt dard bhi tha? | Nahi, bilkul dard nahi hua. |
| Did you feel hot or shivery? | I haven't had a fever. |
| Okay, let me examine you. | Okay, doctor. |

### Arjun

| Student | Patient (mock) |
|---|---|
| What made you come today? | I've had a cough that won't go away. |
| Do you cough up anything and do you smoke? | Lately I've seen little streaks of blood in what I cough up. I've smoked a pack a day for a long time. |
| Kb se ho rha h? | Aap kis baat ke baare mein pooch rahe hain? |
| Thank you. | Ji doctor. |

### Rohan

| Student | Patient (mock) |
|---|---|
| आपको क्या परेशानी है? | मेरी आँखें पीली हो गई हैं और पेशाब गहरा आ रहा है। |
| पाखाने का रंग और भूख कैसी है? | पाखाने का रंग बहुत हल्का है। खाने का मन ही नहीं करता। |
| Pehle v hua tha kya? | Pehle aisa hua tha ya nahi, theek se yaad nahi. |
| Thik hai. | Ji, theek hai doctor. |

### Sai

| Student | Patient (mock) |
|---|---|
| Ky hua h apko? | Peshab shuru hone mein der lagti hai aur dhaar kamzor hai. |
| How many times do you get up to pee at night? | I get up four or five times a night to pee. I still feel like I need to go. |
| पेशाब में दर्द भी है? | पेशाब करते समय दर्द नहीं होता। |
| Accha ji. | Ji, theek hai doctor. |

### Vikram

| Student | Patient (mock) |
|---|---|
| What happened? | I've got a terrible pain on the right side of my back. |
| Dard kaha kaha ho rha? | Kamar ke daayi taraf se neeche andkosh tak jaata hai. |
| Ulti kitni baar hui? | Do baar ulti hui hai. |
| Mai hu na, aap theek ho jayenge. | Shukriya doctor, aapki baat sunkar achha laga. |

### Ananya

| Student | Patient (mock) |
|---|---|
| Abhi kaisa lg rha hai? | Bahut jaldi thak jaati hoon. Seedhiyaan chadhte hi saans phool jaati hai. |
| Do stairs make it worse? | Even one flight of stairs leaves me out of breath. |
| Aur koi dikkat v hai? | Dil tez dhadakta hai aur khade hone par chakkar aata hai. |
| Okay. | Ji, theek hai doctor. |

### Diya

| Student | Patient (mock) |
|---|---|
| What is bothering you today? | My mouth feels dry and I'm thirsty all the time. |
| Kitna paani peeti hain? | Roz paanch litre se zyada paani peeti hoon. |
| How about your weight and your appetite? | I've lost five kilos in a month, even though I eat well. My appetite is still good. |
| Thank you. | You're welcome, doctor. |

### Priya

| Student | Patient (mock) |
|---|---|
| Ky hua h apko? | Peshab karte samay bahut jalan hoti hai. |
| Kb se ho rha h? | Do din se jalan hai. |
| Jalan ke saath bukhar bhi tha? | Mujhe bukhar nahi aaya. |
| Aap tension mt lo. | Shukriya doctor, aapki baat sunkar achha laga. |

### Ishita

| Student | Patient (mock) |
|---|---|
| क्या हुआ आपको? | अचानक बाएँ हाथ-पैर में ताकत नहीं रही। मैं गिर गई। |
| Can you tell me which side feels weak? | It's my left arm and leg. They suddenly felt weak. |
| Anything else your family noticed about your face? | My family says my words sound unclear and my mouth looks crooked on the left. |
| Okay, let me examine you. | Okay, doctor. |

### Meera

| Student | Patient (mock) |
|---|---|
| Tell me what brings you here. | Both my knees hurt. Walking has been getting harder. |
| Kya chalne se dard badhta hai? | Chalne ya der tak khade rehne se badhta hai. Aaraam se kam hota hai. |
| And when you rest? | Walking or standing a long time makes it worse. Rest helps. |
| Thik hai. | Ji, theek hai doctor. |

### Aditya

| Student | Patient (mock) |
|---|---|
| How are you feeling now? | I get short of breath when I move around, and now my chest whistles. |
| Do you cough up any phlegm? | I've coughed up white phlegm for over ten years. |
| For how long? | I've coughed up white phlegm for over ten years. |
| Accha ji. | Ji, theek hai doctor. |

### Kavya

| Student | Patient (mock) |
|---|---|
| Ky hua h apko? | Pet mein upar daayi taraf baar baar tez dard uthta hai. |
| Khana khane ke baad dard badhta hai? | Haan, khaaskar tala hua ya ghee wala khaana khaane ke baad. |
| Each time, how long does it last? | It lasts two or three hours at a time. |
| Okay. | Okay, doctor. |

### Rahul

| Student | Patient (mock) |
|---|---|
| What happened last night? | My right big toe hurts so much it woke me up. |
| Chadar lagne se bhi dard hai? | Chaadar chhoone se bhi dard hota hai. |
| Any swelling and what did you eat yesterday? | My right big toe is red, hot and swollen. I had red meat and alcohol yesterday. |
| Thank you. | You're welcome, doctor. |

### Sneha

| Student | Patient (mock) |
|---|---|
| Abhi kaisa lg rha hai? | Pet ke oopar wale hisse mein jalan hoti hai. |
| Does eating help or hurt? | Eating helps a little. The burning comes back two or three hours after meals. |
| Aur kuch? | Bahut dakaar aati hai aur munh khatta ho jaata hai. |
| Theek hai. | Ji, theek hai doctor. |

## Private verification and recovery

The phone-compatible private verifier uses the candidate’s personal-key transport and patient prompt. It plans one model-list request and 47 conversation turns: five for Aarav and three each for the other 14 cases. Fallback attempts consume the same 60-attempt allowance. It stops on the first unrecoverable error or quota exhaustion and can export partial results. Use a single run; verify the associated project shows Free tier and no billing before entering the key. Review and share only the fictional response JSON, never the key. Returning a successful metadata lookup is insufficient for acceptance.

The production backup branch is `backup/pre-natural-dialogue-feb0a9e` at `feb0a9e4f647c3f7249a6ba1df4a110f664fdc13`. Candidate work is isolated on `verification/private-gemini-byok`. No production rollback is required. If a future release needs reversal, restore the verified pre-change Netlify deployment and create a reviewed non-destructive Git revert. The historical `8f7befee219c93409287ee3c2d053f05bf1ec6b8` revision reintroduces browser key persistence, transcript logging and known negative-symptom errors. It was excluded from publication.

Existing site: https://aipatient.netlify.app
