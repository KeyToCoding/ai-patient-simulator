<div align="center">

# Clinical Simulation Suite

**A bilingual AI patient simulator for practicing structured clinical interviews with fictional cases.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Gemini](https://img.shields.io/badge/Google_Gemini-Personal_BYOK-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Netlify Status](https://api.netlify.com/api/v1/badges/40f57b1f-9a9a-46e1-9e8e-356aebde395a/deploy-status)](https://app.netlify.com/sites/aipatient/deploys)

[Live website](https://aipatient.netlify.app) · [Repository](https://github.com/KeyToCoding/ai-patient-simulator)

</div>

> **Educational simulation only.** All cases and vital signs are fictional or illustrative. This application is not a medical device, clinical assessment, diagnostic tool, or source of medical advice.

## Contents

- [Project overview](#project-overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture and conversation flow](#architecture-and-conversation-flow)
- [Technology and repository layout](#technology-and-repository-layout)
- [Run locally](#run-locally)
- [Use Personal Gemini](#use-personal-gemini)
- [Educational feedback and reports](#educational-feedback-and-reports)
- [Privacy and security](#privacy-and-security)
- [Known limitations](#known-limitations)
- [Deployment](#deployment)
- [Research context and author](#research-context-and-author)

## Project overview

Clinical Simulation Suite is a browser-based learning environment for practicing patient-centred history taking. Learners can work through 15 fictional cases, consult in English, Hindi, or informal Hinglish, and review a transcript with transparent educational indicators.

The application offers a local scripted mode that requires no provider key, plus an optional Personal Gemini mode using a learner's own Google AI Studio key. Patient selection, simulated charts, the consultation timer, speech controls, completion review, and JSON report download are available in the local application.

## Screenshots

The previews below were captured from the local application using fictional data and the **Scripted demo** mode. The settings preview contains an empty API-key field. No live Gemini dialogue or credentials are shown.

<table>
  <tr>
    <td width="50%">
      <img src="./docs/screenshots/current/clinical-workspace.png" alt="Desktop workspace showing a fictional patient chart, illustrative vital signs, and a scripted consultation" width="100%" />
      <p align="center"><strong>Clinical workspace</strong><br />Patient chart, simulated vitals, and consultation.</p>
    </td>
    <td width="50%">
      <img src="./docs/screenshots/current/scripted-bilingual-consultation.png" alt="Fictional scripted consultation with English and Hindi doctor messages; patient replies are labeled mock" width="100%" />
      <p align="center"><strong>Bilingual consultation</strong><br />Local scripted responses are visibly labeled; this is not a Gemini transcript.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/screenshots/current/personal-gemini-settings.png" alt="Personal Gemini settings with an empty masked API-key field and local demo mode selected" width="100%" />
      <p align="center"><strong>Personal Gemini settings</strong><br />Masked key entry; connection testing is an explicit provider request.</p>
    </td>
    <td width="50%">
      <img src="./docs/screenshots/current/feedback-dashboard.png" alt="Educational feedback dashboard showing interview coverage, supportive communication indicators, criteria, and transcript" width="100%" />
      <p align="center"><strong>Educational feedback</strong><br />Heuristic observations, not validated clinical or empathy scores.</p>
    </td>
  </tr>
  <tr>
    <td colspan="2">
      <p align="center">
        <img src="./docs/screenshots/current/mobile-patient-chart.png" alt="Responsive mobile patient chart with clearly labeled illustrative vital signs" width="390" />
      </p>
      <p align="center"><strong>Mobile patient chart</strong></p>
    </td>
  </tr>
</table>

<details>
  <summary>Original-project screenshot references</summary>

  These screenshots are preserved from the supplied original project archive. The original feedback image uses keyword-derived percentages labelled “clinical accuracy” and “empathy,” and depicts a simulated Atlas-save action. Those labels were not validated measurements and that action did not persist data. The current application uses educational indicators and truthful local JSON export instead.

  <p align="center">
    <img src="./docs/screenshots/original/fig_bilingual.png" alt="Original project bilingual consultation reference" width="800" />
    <img src="./docs/screenshots/original/fig_vitals.png" alt="Original project simulated-vitals reference" width="800" />
    <img src="./docs/screenshots/original/fig_scoring.png" alt="Original project feedback design reference, not a validated assessment" width="800" />
  </p>
</details>

## Features

- **15 fictional patient cases** with individual histories, medications, allergies, and consultation context.
- **Clinical Simulation Suite dashboard** with patient charts, illustrative vital-sign visualization, patient switching, and a consultation timer.
- **English, Hindi, and Hinglish** text conversations; browser speech recognition offers English (India) and Hindi (India) choices where supported.
- **Browser speech playback** with a voice selector and language-aware voice preferences.
- **Two conversation modes:** local scripted demo without Google requests, or Personal Gemini using the user's own API key.
- **Explicit error handling:** Gemini errors are surfaced; a failed AI response is never silently replaced by a scripted reply.
- **Completion review** with six history-taking criteria, educational observations, strengths, practice suggestions, and the transcript.
- **Local JSON report download** containing the fictional case, consultation transcript, and educational observations.
- **Responsive interface** for desktop and mobile layouts.

## Architecture and conversation flow

The Personal Gemini key is used by the browser to call Google's fixed HTTPS API endpoint directly. Scripted demo requests use the same-origin Next.js route. An optional server-key Gemini path exists but is disabled unless explicitly enabled by server configuration.

- [System architecture diagram](./docs/SYSTEM_ARCHITECTURE.md)
- [AI conversation sequence diagram](./docs/AI_CONVERSATION_FLOW.md)
- [Architecture and feature inventory](./docs/ARCHITECTURE_AND_FEATURES.md)

## Technology and repository layout

**Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Lucide icons, the Google Gen AI JavaScript SDK, and browser SpeechRecognition/SpeechSynthesis APIs where available.

```text
src/
  app/                      Next.js UI, layout, and same-origin chat route
  backend/                  Prompts, mock/live services, validation, assessment, reports
  db/patients.ts            Fictional patient case catalogue
  frontend/                 BYOK browser client, UI components, and shared types
tests/                      Automated unit and integration tests
docs/
  screenshots/current/      Current local UI previews
  screenshots/original/     Preserved original-project references
```

## Run locally

Use Node.js 22 or later and npm:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Scripted demo mode is selected by default and needs no API key or `.env.local` file.

To run the checks or build locally:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

To serve a production build, run `npm run start` after `npm run build`.

## Use Personal Gemini

Personal Gemini is optional. Before connecting, choose the intended Google AI Studio project and verify its current free-tier eligibility, remaining request budget, usage limits, and billing settings. The application cannot confirm or enforce project-wide quota.

1. Open **Settings** and enter your key in the masked **Personal Gemini API key** field.
2. Select **Connect and test Gemini**. This sends a fictional patient question to Google and may try another configured model if needed; it consumes provider request budget.
3. Personal Gemini activates only after the provider returns non-empty generated patient text. The active model is displayed in the application.

The key is held in tab memory and sent directly from the browser to Google; it is not sent to the app server or saved in browser storage. No server key or `.env.local` file is needed for Personal Gemini. The currently configured model order is `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, then `gemini-3.1-flash-lite`. Retries and fallback are bounded; authentication, permission, and quota failures remain explicit.

The non-secret request-attempt counter is stored in `sessionStorage` and scoped to the current tab. Its local 60-attempt guard is **not** a Google-project quota, a billing cap, or a cross-tab limit. Retrying or falling back to another model may use additional attempts. Check Google AI Studio directly for project-wide usage.

An optional shared server-side Gemini mode is disabled by default. It requires explicit server configuration and a server-side key; the browser-entered Personal Gemini key is never used as that credential.

## Educational feedback and reports

Feedback is computed locally from **doctor messages**, not patient replies:

- **Interview Coverage** is the percentage of six history-taking criteria with at least one configured keyword observation.
- **Supportive Communication Indicators** counts doctor messages containing configured supportive-language markers.
- A checklist, observed strengths, practice suggestions, transcript, and session details provide review context.

These are educational keyword observations, not validated clinical accuracy, diagnostic correctness, empathy measurement, or patient-outcome measures. A matching term does not prove a topic was adequately explored. English, Hindi, and Hinglish phrase recognition is limited and can miss paraphrases or create false matches.

The JSON report is assembled in the browser and downloaded to the device. It is not uploaded or saved to MongoDB, Atlas, or another external database. There is no server-side consultation persistence.

## Privacy and security

- Use fictional training information only; do not enter real patient or other sensitive data.
- In **Scripted demo** mode, the application does not contact Gemini.
- In **Personal Gemini** mode, the selected fictional case and recent conversation are sent from the browser to Google for generation. The app does not proxy that request.
- The API key remains in browser memory for the active tab. Non-secret preferences and the tab-scoped attempt counter may be stored locally.
- In-app conversation state is transient; reports are downloaded locally.
- Google processes Personal Gemini requests under the user's Google project and applicable provider terms. Review those terms and settings before connecting.

See [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md) and [docs/SECURITY_REVIEW.md](./docs/SECURITY_REVIEW.md) for additional details.

## Known limitations

- The simulator and case content are educational and fictional; there has been no clinical validation.
- The local rubric is heuristic and cannot assess question quality, diagnosis, or actual empathy.
- Scripted responses are template/keyword based and may misunderstand negation, dialect, or code-switching.
- Gemini context is limited to recent messages and request-size bounds; the full in-tab transcript is available for local export.
- Speech features depend on browser support, microphone permissions, installed voices, and device behavior.
- Simulated vital signs are illustrative values, not measurements.
- The optional server live route has no distributed per-user quota or abuse controls; keep it disabled on public hosting.

See [the full limitations list](./docs/KNOWN_LIMITATIONS.md).

## Deployment

The existing production website is [aipatient.netlify.app](https://aipatient.netlify.app). The verified Netlify site is connected to this GitHub repository, uses Next.js, builds with `npm run build`, publishes `.next`, and deploys `main` as its production branch. Pull-request deploy previews are enabled; untrusted deploys require approval. The local release branch has not been pushed or deployed.

After explicit release approval, update the source branch of PR #1, review its checks and Netlify preview, and merge only after separate approval. A merge to `main` triggers the existing Git-connected production workflow. Do not use a direct production deploy command. See [deployment readiness and release steps](./docs/DEPLOYMENT_READINESS.md).

## Research context and author

The project originated in **Kartikey Vishwakarma's AI and Healthcare research work at IIIT Naya Raipur**. This is project-history acknowledgement only; it does not imply institutional endorsement, clinical validation, or published research findings.

**Original author and maintainer: Kartikey Vishwakarma**

- GitHub: [@KeyToCoding](https://github.com/KeyToCoding)
- LinkedIn: [Kartikey Vishwakarma](https://www.linkedin.com/in/kartikey28/)

AI-assisted development tools do not change project ownership or author attribution.
