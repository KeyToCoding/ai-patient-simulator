# AI Conversation Flow

This sequence shows Personal Gemini activation, continued patient roleplay, explicit error handling, and local educational review. Scripted demo is a separate, user-selected mode.

```mermaid
sequenceDiagram
    actor Learner
    participant UI as Browser UI
    participant BYOK as PersonalGeminiSession
    participant Google as Google Gemini API
    participant App as Same-origin /api/chat
    participant Review as Local assessment and report

    Learner->>UI: Select fictional case and enter key in Settings
    UI->>BYOK: Connect and test with active case
    Note over BYOK: Key remains in browser memory
    loop Bounded retry and eligible model fallback
        BYOK->>Google: Generate fictional patient reply<br/>key sent directly to Google
        Google-->>BYOK: Generated text or provider response
    end
    alt Non-empty generated text received
        BYOK-->>UI: Activate Personal Gemini and show model
    else Provider or configuration error
        BYOK-->>UI: Show explicit user-oriented error
        Note over UI: No automatic switch to scripted replies
    end

    loop Consultation turns
        Learner->>UI: Send doctor message
        alt Personal Gemini is active
            UI->>BYOK: Send bounded recent transcript and case
            BYOK->>Google: Direct HTTPS generation request
            Google-->>BYOK: Patient reply or provider error
            alt Valid generated reply
                BYOK-->>UI: Patient reply and active model
            else Error or cancellation
                BYOK-->>UI: Preserve message and expose retry/error controls
            end
        else Learner explicitly selected Scripted demo
            UI->>App: POST with mode=mock
            App-->>UI: Local scripted reply marked isMock=true
        end
    end

    Learner->>UI: Complete consultation
    UI->>Review: Assess doctor messages and transcript locally
    Review-->>UI: Educational indicators and report data
    Learner->>UI: Download JSON report
    Note over Review: Download stays on the learner's device
```

## Provider request notes

- The connection test sends a fictional patient question to Google and consumes provider request budget.
- The configured BYOK model order is `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, then `gemini-3.1-flash-lite`. The successful model is displayed and preferred for subsequent requests in that tab.
- Transient retry and fallback work share a bounded attempt budget. Authentication, permission, and quota failures are reported rather than silently retried as mock responses.
- The tab-scoped attempt guard is not a project-wide Google quota or billing limit. Check project usage in Google AI Studio.
- The local assessment does not make Gemini requests.
