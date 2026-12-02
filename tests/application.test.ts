import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { GenerateContentResponse } from "@google/genai";
import { PATIENTS } from "@/db/patients";
import {
  createChatPostHandler,
  isLiveModeEnabled,
} from "@/app/api/chat/route";
import { assessConsultation } from "@/backend/assessment";
import {
  ChatServiceError,
  GEMINI_MODEL_FALLBACKS,
  processChatRequest,
  type ChatProvider,
} from "@/backend/chatService";
import { detectLanguage } from "@/backend/language";
import { getMockResponse } from "@/backend/mockService";
import {
  createSessionReport,
  createSessionReportFilename,
} from "@/backend/sessionReport";
import type { Message } from "@/frontend/types";

const jane = PATIENTS.find((patient) => patient.id === "jane");
assert.ok(jane);

const doctorMessage = { sender: "doctor" as const, text: "Are you in pain?" };

function providerWith(
  generateContent: ChatProvider["generateContent"],
): ChatProvider {
  return { generateContent };
}

function providerResponse(text: string) {
  return { text } as GenerateContentResponse;
}

describe("consultation mode selection", () => {
  it("uses only the local mock response when mock mode has a server key", async () => {
    let providerCalls = 0;
    const result = await processChatRequest(
      {
        mode: "mock",
        messages: [doctorMessage],
        patient: jane,
        apiKey: "server-key-must-not-be-used",
      },
      {
        mockDelayMs: 0,
        createProvider: () => {
          providerCalls += 1;
          return providerWith(async () => providerResponse("live"));
        },
      },
    );

    assert.equal(result.isMock, true);
    assert.match(result.text, /didn't hurt/i);
    assert.equal(providerCalls, 0);
  });

  it("uses the injected provider only for explicit live mode", async () => {
    const models: string[] = [];
    const result = await processChatRequest(
      {
        mode: "live",
        messages: [doctorMessage],
        patient: jane,
        apiKey: "test-key",
      },
      {
        createProvider: (apiKey) => {
          assert.equal(apiKey, "test-key");
          return providerWith(async (params) => {
            models.push(params.model);
            return providerResponse("A test provider response.");
          });
        },
      },
    );

    assert.equal(result.isMock, false);
    assert.equal(result.text, "A test provider response.");
    assert.deepEqual(models, [GEMINI_MODEL_FALLBACKS[0]]);
  });

  it("falls back only for a model-unavailable response", async () => {
    const models: string[] = [];
    const result = await processChatRequest(
      {
        mode: "live",
        messages: [doctorMessage],
        patient: jane,
        apiKey: "test-key",
      },
      {
        createProvider: () =>
          providerWith(async (params) => {
            models.push(params.model);
            if (models.length < GEMINI_MODEL_FALLBACKS.length) {
              throw Object.assign(new Error("Model not found"), { status: 404 });
            }
            return providerResponse("Fallback response.");
          }),
      },
    );

    assert.equal(result.modelUsed, GEMINI_MODEL_FALLBACKS.at(-1));
    assert.deepEqual(models, GEMINI_MODEL_FALLBACKS);
  });

  it("does not retry or expose provider details for a rate-limit error", async () => {
    let calls = 0;
    await assert.rejects(
      processChatRequest(
        {
          mode: "live",
          messages: [doctorMessage],
          patient: jane,
          apiKey: "secret-test-key",
        },
        {
          createProvider: () =>
            providerWith(async () => {
              calls += 1;
              throw Object.assign(new Error("quota for secret-test-key"), {
                status: 429,
              });
            }),
        },
      ),
      (error: unknown) => {
        assert.ok(error instanceof ChatServiceError);
        assert.equal(error.code, "rate_limited");
        assert.equal(error.message.includes("secret-test-key"), false);
        return true;
      },
    );
    assert.equal(calls, 1);
  });

  it("cancels a pending mock response when its request is aborted", async () => {
    const controller = new AbortController();
    const request = processChatRequest(
      {
        mode: "mock",
        messages: [doctorMessage],
        patient: jane,
        signal: controller.signal,
      },
      { mockDelayMs: 10_000 },
    );
    controller.abort();

    await assert.rejects(request, (error: unknown) => {
      assert.ok(error instanceof ChatServiceError);
      assert.equal(error.code, "aborted");
      return true;
    });
  });
});

describe("API validation and canonical cases", () => {
  it("requires the exact server opt-in value to enable live mode", () => {
    assert.equal(isLiveModeEnabled(undefined), false);
    assert.equal(isLiveModeEnabled(""), false);
    assert.equal(isLiveModeEnabled("TRUE"), false);
    assert.equal(isLiveModeEnabled("true"), true);
  });

  it("uses the selected canonical case and does not request a key in mock mode", async () => {
    let keyLookups = 0;
    let receivedPatientId: string | undefined;
    let receivedKey: string | undefined;
    const handler = createChatPostHandler({
      isLiveModeEnabled: () => false,
      getApiKey: () => {
        keyLookups += 1;
        return "server-key";
      },
      processRequest: async (params) => {
        receivedPatientId = params.patient.id;
        receivedKey = params.apiKey;
        return { text: "mock reply", isMock: true };
      },
    });

    const response = await handler(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "mock",
          patientId: "jane",
          patient: { id: "spoofed", history: "untrusted override" },
          messages: [doctorMessage],
        }),
      }),
    );

    assert.equal(response.status, 200);
    assert.equal(keyLookups, 0);
    assert.equal(receivedPatientId, "jane");
    assert.equal(receivedKey, undefined);
    assert.equal(response.headers.get("cache-control"), "no-store");
  });

  it("rejects oversized and invalid patient requests before processing", async () => {
    let processorCalls = 0;
    const handler = createChatPostHandler({
      isLiveModeEnabled: () => false,
      getApiKey: () => undefined,
      processRequest: async () => {
        processorCalls += 1;
        return { text: "unexpected", isMock: true };
      },
    });

    const oversized = await handler(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": "70000",
        },
        body: "{}",
      }),
    );
    const invalidPatient = await handler(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "mock",
          patientId: "unknown",
          messages: [doctorMessage],
        }),
      }),
    );

    assert.equal(oversized.status, 413);
    assert.equal(invalidPatient.status, 400);
    assert.equal(processorCalls, 0);
  });

  it("rejects live mode before key lookup or provider processing when server opt-in is absent", async () => {
    let keyLookups = 0;
    let processorCalls = 0;
    const handler = createChatPostHandler({
      isLiveModeEnabled: () => false,
      getApiKey: () => {
        keyLookups += 1;
        return "server-key";
      },
      processRequest: async () => {
        processorCalls += 1;
        return { text: "unexpected", isMock: false };
      },
    });

    const response = await handler(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "live",
          patientId: "jane",
          messages: [doctorMessage],
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.code, "live_mode_disabled");
    assert.equal(keyLookups, 0);
    assert.equal(processorCalls, 0);
  });

  it("rejects live mode without configured server credentials", async () => {
    let processorCalls = 0;
    const handler = createChatPostHandler({
      isLiveModeEnabled: () => true,
      getApiKey: () => undefined,
      processRequest: async () => {
        processorCalls += 1;
        return { text: "unexpected", isMock: false };
      },
    });

    const response = await handler(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "live",
          patientId: "jane",
          messages: [doctorMessage],
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.code, "missing_credentials");
    assert.equal(processorCalls, 0);
  });
});

describe("language, mock responses, assessment and export", () => {
  it("detects English, Hinglish, and Devanagari Hindi", () => {
    assert.equal(detectLanguage("How long have you had this?"), "english");
    assert.equal(detectLanguage("Aapko bukhar kab se hai?"), "hinglish");
    assert.equal(detectLanguage("आपको बुखार कब से है?"), "hindi-devanagari");
  });

  it("does not infer unrecorded pain, fever, or smoking status in mock mode", () => {
    const painReply = getMockResponse([doctorMessage], jane);
    const smokingReply = getMockResponse([{ sender: "doctor", text: "Do you smoke?" }], jane);
    assert.match(painReply, /didn't hurt/i);
    assert.match(smokingReply, /not sure/i);
    assert.doesNotMatch(smokingReply, /I do not smoke/i);
  });

  it("counts rubric observations only from doctor messages", () => {
    const assessment = assessConsultation([
      { sender: "patient", text: "I have pain and a fever." },
      { sender: "doctor", text: "How long have you had the pain?" },
      { sender: "patient", text: "मुझे दवा, बुखार, दर्द और चिंता है।" },
    ]);

    assert.equal(assessment.criteria.find((item) => item.id === "onset")?.observed, true);
    assert.equal(assessment.criteria.find((item) => item.id === "pain")?.observed, true);
    assert.equal(assessment.criteria.find((item) => item.id === "fever")?.observed, false);
    assert.equal(assessment.criteria.find((item) => item.id === "history")?.observed, false);
    assert.equal(assessment.empathyMessagesObserved, 0);
    assert.equal(assessment.totalCriteria, 6);
  });

  it("recognizes English, Hindi, and Hinglish rubric terms in doctor messages", () => {
    const assessment = assessConsultation([
      {
        sender: "doctor",
        text: "Yeh takleef kab se hai? Dard ya bukhar? Koi purani bimari ya dawa? Tambaku ya sharab? Bhookh aur wazan mein badlav? Main samajh sakta hoon; aap aaram se batayein.",
      },
      {
        sender: "doctor",
        text: "आपकी तकलीफ़ कब शुरू हुई? कोई दवा या पुरानी बीमारी? तंबाकू या शराब? भूख या वजन में बदलाव? मैं आपकी चिंता समझता हूँ और मदद के लिए हूँ।",
      },
    ]);

    assert.equal(assessment.observedCriteria, 6);
    assert.equal(assessment.empathyMessagesObserved, 2);
    assert.ok(assessment.criteria.find((item) => item.id === "onset")?.matchedTerms.includes("kab se"));
    assert.ok(assessment.criteria.find((item) => item.id === "history")?.matchedTerms.includes("पुरानी बीमारी"));
    assert.ok(assessment.empathyTerms.includes("samajh sakta"));
    assert.ok(assessment.empathyTerms.includes("चिंता"));
  });

  it("preserves the original English rubric topics and baseline keyword coverage", () => {
    const assessment = assessConsultation([
      {
        sender: "doctor",
        text: "I'm sorry, I understand your concern. When did this first start in the morning? Any pain, hurt, or ache? Any fever or temp? Tell me about your history, medication, and past conditions. Any weight loss or diet changes? Do you smoke or use tobacco or cigarettes?",
      },
    ]);

    assert.equal(assessment.totalCriteria, 6);
    assert.equal(assessment.observedCriteria, 6);
    assert.ok(assessment.empathyTerms.includes("sorry"));
    assert.ok(assessment.empathyTerms.includes("understand"));
    assert.equal(assessment.empathyMessagesObserved, 1);
    assert.deepEqual(
      assessment.criteria.map(({ id }) => id),
      ["onset", "pain", "history", "lifestyle", "fever", "weightDiet"],
    );
  });

  it("builds a structured JSON report with mock response metadata", () => {
    const messages: Message[] = [
      {
        id: "doctor-1",
        sender: "doctor",
        text: "How long have you had this?",
        timestamp: new Date("2026-01-01T10:00:00.000Z"),
      },
      {
        id: "patient-1",
        sender: "patient",
        text: "Since yesterday.",
        timestamp: new Date("2026-01-01T10:00:01.000Z"),
        isMock: true,
      },
    ];
    const report = createSessionReport({
      patient: jane,
      messages,
      assessment: assessConsultation(messages),
      sessionStartedAt: Date.parse("2026-01-01T10:00:00.000Z"),
      durationSeconds: 42.8,
      exportedAt: new Date("2026-01-01T10:01:00.000Z"),
    });

    assert.equal(report.schemaVersion, 1);
    assert.equal(report.patient.dataType, "fictional training case");
    assert.equal(report.consultation.messages[1].responseMode, "mock");
    assert.equal(report.consultation.messageCount, 2);
    assert.equal(report.session.durationSeconds, 42);
  });

  it("uses the export timestamp to distinguish report filenames", () => {
    const first = createSessionReportFilename(
      "aarav",
      new Date("2026-11-29T11:00:00.000Z"),
    );
    const second = createSessionReportFilename(
      "aarav",
      new Date("2026-11-29T11:00:00.001Z"),
    );

    assert.notEqual(first, second);
    assert.match(first, /^clinical-simulation-aarav-2026-11-29T11-00-00-000Z\.json$/);
  });
});
