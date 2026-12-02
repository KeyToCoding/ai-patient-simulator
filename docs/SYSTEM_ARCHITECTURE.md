# System Architecture

The simulator has a browser-owned consultation experience, a same-origin route for scripted responses, and an optional server-key Gemini path. Personal Gemini is intentionally a separate direct browser-to-Google connection.

```mermaid
flowchart LR
    learner([Learner])

    subgraph browser[Browser session]
        ui[Next.js consultation UI]
        cases[15 fictional local cases]
        byok[PersonalGeminiSession<br/>key held in tab memory]
        voice[Browser speech recognition<br/>and speech synthesis]
        assessment[Local keyword-observation<br/>assessment]
        report[Local JSON report download]
        ui --> cases
        ui --> voice
        ui --> assessment
        assessment --> report
        ui --> byok
    end

    subgraph app[Next.js application server]
        route[Same-origin POST /api/chat<br/>request validation]
        mock[Local scripted mock service]
        optional[Optional server-key Gemini<br/>disabled by default]
        route --> mock
        route -. "only when GEMINI_LIVE_ENABLED=true" .-> optional
    end

    google[Google Gemini API]

    learner --> ui
    ui -->|"Scripted demo: explicit mock request"| route
    mock -->|"isMock=true response"| ui
    byok -->|"Personal Gemini: HTTPS generation request<br/>x-goog-api-key header"| google
    google -->|"Generated text or provider error"| byok
    optional -->|"Only when explicitly configured"| google
```

## Boundaries

- The browser-entered key is used only by the browser's Personal Gemini client; it is not sent to the app server.
- Scripted demo uses the local route and does not contact Google.
- The optional server-key path is disabled unless server configuration explicitly enables it. It is not the BYOK path.
- Interview Coverage and Supportive Communication Indicators are computed locally from doctor messages. They are educational keyword observations, not clinical or empathy measurements.
- Conversation state is held in the active browser session. Reports are downloaded locally; there is no database persistence.
- Gemini context is limited to recent messages and request-size limits. The complete in-tab transcript remains available for the report.
