# Clinical Simulation Suite

A bilingual, browser-based educational patient-consultation simulator using fictional patient cases and illustrative simulation data. It is for education and demonstration only—not a medical device, diagnostic tool, or source of medical advice.

**Existing website:** [aipatient.netlify.app](https://aipatient.netlify.app)

## Features

- 15 fictional clinical scenarios with patient-specific histories, medications, allergies, differential information, and consultation context.
- Responsive consultation workspace with a patient chart and clearly identified simulated vital signs.
- English, Devanagari Hindi, and informal Hinglish patient conversations.
- Browser-native voice input and patient voice playback, including English (India) and Hindi (India) language choices where supported.
- Consultation timer, patient switching, session restart, completion review, and full transcript.
- Local mock mode for practice without a Gemini key or external AI request.
- Optional Personal Gemini mode using your own API key; connection is activated only after generated patient text is received.
- Browser-generated JSON report download. Reports are not uploaded or saved to an external database.

## Screenshots

### Current application

The current screenshots use fictional cases and local mock responses; they contain no live Gemini conversation or patient data.

<p align="center">
  <img src="./docs/screenshots/current/clinical-workspace.png" alt="Current responsive clinical workspace with patient chart and consultation" width="900" />
</p>

<p align="center">
  <img src="./docs/screenshots/current/feedback-dashboard.png" alt="Current educational review with interview coverage, supportive-language indicators, checklist, and transcript" width="900" />
</p>

### Original project references

These are historical screenshots from the supplied original project archive. The old scoring view displays keyword-derived percentages under clinical-accuracy and empathy labels and a simulated Atlas-save action. Those labels were not validated measurements, and the save action did not persist data; the current application instead uses explicitly educational indicators and local report export.

<p align="center">
  <img src="./docs/screenshots/original/fig_bilingual.png" alt="Historical original bilingual consultation workspace" width="800" />
</p>

<p align="center">
  <img src="./docs/screenshots/original/fig_vitals.png" alt="Historical original simulated-vitals chart" width="800" />
</p>

<p align="center">
  <img src="./docs/screenshots/original/fig_scoring.png" alt="Historical original feedback screen, shown as a design reference only" width="800" />
</p>

## Technology

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS 4 and Lucide icons
- Google Gen AI JavaScript SDK (`@google/genai`)
- Browser SpeechRecognition and SpeechSynthesis APIs where available

## Run locally

Use Node.js 22 or later:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local Mock mode is selected by default and requires no API key. To create a production build locally, run:

```bash
npm run build
npm run start
```

## Personal Gemini API key

1. Open **Settings** in the application.
2. Enter your own Gemini API key in the masked field.
3. Select **Connect and test Gemini** and wait for a generated patient reply.

The test uses a fictional case and consumes a provider request. Personal Gemini requests go directly from your browser to Google; the key is held in tab memory and is not sent to this application's server or saved in browser storage. The UI displays the active model after a successful generated reply. Provider errors remain visible; the application does not silently substitute mock responses for a failed Gemini conversation.

The non-secret request-attempt counter is stored in `sessionStorage` for the current tab. It is a local tab-scoped guard—not a Google-project quota, billing cap, or cross-tab limit. Check your Google AI Studio project, quota, and billing settings before connecting. Provider requests may be subject to Google's limits or charges.

No `.env.local` file or server key is required for Personal Gemini. The optional shared server-side live mode is disabled by default and requires explicit server-side configuration; a personal key entered in Settings is never used as a server credential.

## Educational feedback and limitations

The completion dashboard provides:

- **Interview Coverage:** the percentage of six rubric areas with at least one configured keyword match in doctor messages.
- **Supportive Communication Indicators:** the fraction of doctor messages containing configured supportive-language markers.
- A six-criterion history-taking checklist, observed strengths, practice prompts, and the consultation transcript.

These are transparent keyword observations, not validated clinical scores. They do not assess whether questions were adequate, measure actual empathy, establish diagnostic accuracy, or predict patient outcomes. A matching word is not proof that a topic was meaningfully explored. English, Hindi, and Hinglish recognition uses a limited local phrase list and can miss paraphrases or produce false matches.

The exported JSON report contains the fictional case details, transcript, session metadata, and educational rubric observations. It is generated in the browser and downloaded locally. There is no MongoDB/Atlas integration or server-side consultation persistence.

Other limitations:

- Gemini context is bounded to recent consultation messages and request-size limits; the complete transcript remains available for the local report.
- Voice input and playback depend on browser support, microphone permission, installed voices, and device behavior.
- Simulated vital signs are illustrative values, not clinical measurements.
- The application has not been clinically validated and must not be used to guide real patient care.

## Privacy and safe use

- Use only fictional training conversations. Do not enter real patient information or other sensitive data.
- In Local Mock mode, the application does not contact Gemini.
- In Personal Gemini mode, the selected fictional case and conversation are sent to Google for generation; they do not pass through this application's backend.
- Conversation state is held in the current browser session and is not uploaded or persisted by the application. Browser preferences may be stored locally.
- JSON reports are downloaded to the device and are not transmitted to a database.

See [docs/ARCHITECTURE_AND_FEATURES.md](./docs/ARCHITECTURE_AND_FEATURES.md), [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md), and [docs/SECURITY_REVIEW.md](./docs/SECURITY_REVIEW.md) for additional implementation details.

## Author and maintainer

**Kartikey Vishwakarma** is the original project author and maintainer.

- GitHub: [KeyToCoding](https://github.com/KeyToCoding)
- LinkedIn: [Kartikey Vishwakarma](https://www.linkedin.com/in/kartikey28/)

Development tools and AI assistance do not change project ownership or maintainer attribution.
