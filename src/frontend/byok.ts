import { createSystemInstruction, GEMINI_MODEL_FALLBACKS } from "../backend/patientPrompt";
import { validateChatRequest } from "../backend/chatValidation";
import type { Patient } from "../db/patients";
import type { ChatMessage } from "../backend/chatService";

const endpoint = "https://generativelanguage.googleapis.com/v1beta/models";
const attemptCountStorageKey = "ai-patient-simulator.gemini-attempts";
const retryableServerStatuses = new Set([500, 502, 503, 504]);
const safeProviderCodes = new Set([
  "API_KEY_EXPIRED",
  "API_KEY_HTTP_REFERRER_BLOCKED",
  "API_KEY_INVALID",
  "API_KEY_SERVICE_BLOCKED",
  "INVALID_ARGUMENT",
  "MODEL_NOT_FOUND",
  "NOT_FOUND",
  "PERMISSION_DENIED",
  "QUOTA_EXCEEDED",
  "QUOTA_EXHAUSTED",
  "RATE_LIMIT_EXCEEDED",
  "RESOURCE_EXHAUSTED",
  "SERVICE_DISABLED",
  "UNAUTHENTICATED",
  "UNAVAILABLE",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readAttemptCount(): number {
  if (typeof window === "undefined") return 0;
  const saved = window.sessionStorage.getItem(attemptCountStorageKey);
  if (saved === null) return 0;
  const count = Number(saved);
  if (!Number.isSafeInteger(count) || count < 0 || count > 60) {
    throw new Error("The saved Gemini attempt count cannot be verified.");
  }
  return count;
}

// The user's browser sends this credential only to Google's fixed HTTPS origin.
async function google(path: string, key: string, signal: AbortSignal, body?: object) {
  const timeout = AbortSignal.timeout(20_000);
  try {
    return await fetch(endpoint + path, {
      method: body ? "POST" : "GET", mode: "cors", credentials: "omit",
      redirect: "error", cache: "no-store", referrerPolicy: "no-referrer",
      signal: AbortSignal.any([signal, timeout]),
      headers: { "x-goog-api-key": key, ...(body && {"Content-Type": "application/json"}) },
      ...(body && {body: JSON.stringify(body)}),
    });
  } catch {
    throw new Error(signal.aborted ? "Request canceled." : timeout.aborted ? "Google timed out. Retry your saved message." : "Google could not be reached. Check the connection and try again.");
  }
}

async function safeErrorCodes(response: Response): Promise<string[]> {
  const body: unknown = await response.clone().json().catch(() => null);
  if (!isRecord(body) || !isRecord(body.error)) return [];

  const rawCodes: unknown[] = [body.error.status];
  if (Array.isArray(body.error.details)) {
    rawCodes.push(...body.error.details.flatMap((detail: unknown) =>
      isRecord(detail) ? [detail.reason] : [],
    ));
  }

  return [...new Set(rawCodes.filter(
    (code): code is string => typeof code === "string" && safeProviderCodes.has(code),
  ))];
}

function errorDetail(status: number, model: string, codes: string[]): string {
  return ` (HTTP ${status}, ${model}${codes.length ? ", " + codes.join(", ") : ""}).`;
}

function failure(status: number, model: string, codes: string[]): Error {
  const detail = errorDetail(status, model, codes);

  if (codes.includes("API_KEY_HTTP_REFERRER_BLOCKED")) {
    return new Error("Google blocked this key for the current website. Check its website/referrer restrictions." + detail);
  }
  if (codes.includes("SERVICE_DISABLED") || codes.includes("API_KEY_SERVICE_BLOCKED")) {
    return new Error("Gemini API access is disabled or restricted for this Google project. Check the project's API access." + detail);
  }
  if (status === 401 || codes.some(code =>
    ["API_KEY_EXPIRED", "API_KEY_INVALID", "UNAUTHENTICATED"].includes(code),
  )) {
    return new Error("Google rejected the API key. Check that it is active and belongs to a project with Gemini API access." + detail);
  }
  if (status === 403 || codes.includes("PERMISSION_DENIED")) {
    return new Error("Google denied this project's access. Check API-key restrictions and project eligibility." + detail);
  }
  if (status === 400 || codes.includes("INVALID_ARGUMENT")) {
    return new Error("Google rejected the request format. Check the request and model configuration; it was not retried." + detail);
  }
  if (status === 429 && codes.includes("RATE_LIMIT_EXCEEDED")) {
    return new Error("Google is rate-limiting this project. The bounded retry did not succeed; wait before retrying." + detail);
  }
  if (status === 429) {
    return new Error("Google reports a quota or rate limit. Requests stopped; check usage and limits in Google AI Studio." + detail);
  }
  if (status === 408) {
    return new Error("Google timed out while processing this request. Retry the saved message." + detail);
  }
  if (retryableServerStatuses.has(status)) {
    return new Error("Google remains temporarily unavailable or overloaded after bounded retries. Retry the saved message later." + detail);
  }
  return new Error("Google could not complete the request. Retry the saved message later." + detail);
}

// One instance per tab. Count validation and each model attempt, even if canceled.
export class PersonalGeminiSession {
  private key = "";
  private attempts = 0;
  private quotaStopped = false;
  private models: string[] = [];
  private attemptStorageUnavailable = false;
  constructor() {
    try {
      this.attempts = readAttemptCount();
    } catch {
      this.attemptStorageUnavailable = true;
    }
  }
  get model() { return this.models[0]; }
  clear() { this.key = ""; this.models = []; this.quotaStopped = false; }
  get connected() { return Boolean(this.key); }
  get attemptCount() { return this.attempts; }

  private reserve() {
    if (this.quotaStopped) throw new Error("Quota usage limit reached. Disconnect before validating another key.");
    if (this.attemptStorageUnavailable) {
      throw new Error("Gemini usage cannot be safely tracked in this tab. Enable session storage before connecting.");
    }
    if (typeof window === "undefined") {
      if (this.attempts >= 60) throw new Error("This tab has used its 60 Gemini attempts. You can finish the report or switch to demo.");
      this.attempts++;
      return;
    }

    let current: number;
    try {
      current = Math.max(this.attempts, readAttemptCount());
    } catch {
      throw new Error("The saved Gemini attempt count cannot be verified. No Google request was sent.");
    }
    if (current >= 60) {
      this.attempts = current;
      throw new Error("This tab has used its 60 Gemini attempts. You can finish the report or switch to demo.");
    }
    try {
      window.sessionStorage.setItem(attemptCountStorageKey, String(current + 1));
    } catch {
      throw new Error("Could not save this tab's Gemini attempt count. No Google request was sent.");
    }
    this.attempts = current + 1;
  }

  async connect(key: string, signal: AbortSignal, patient: Patient) {
    if (!key || key.length > 512 || /\s/u.test(key)) throw new Error("Enter a valid Gemini API key.");
    const reply = await this.generate(key, GEMINI_MODEL_FALLBACKS, patient, [{sender:"doctor", text:"What brings you in today?"}], signal);
    signal.throwIfAborted();
    this.models = [reply.modelUsed, ...GEMINI_MODEL_FALLBACKS.filter(m => m !== reply.modelUsed)];
    this.key = key;
    return reply;
  }

  async reply(patient: Patient, messages: ChatMessage[], signal: AbortSignal) {
    if (!this.connected) throw new Error("Reconnect your Gemini key in Settings.");
    const reply = await this.generate(this.key, this.models, patient, messages, signal);
    this.models = [reply.modelUsed, ...this.models.filter(m => m !== reply.modelUsed)];
    return reply;
  }

  private async generate(key: string, models: readonly string[], patient: Patient, messages: ChatMessage[], signal: AbortSignal) {
    const checked = validateChatRequest({mode:"live", patientId:patient.id, messages}, [patient]);
    const body = {
      systemInstruction: {parts: [{text: createSystemInstruction(patient)}]},
      contents: checked.messages.map(m => ({
        role: m.sender === "doctor" ? "user" : "model", parts: [{text:m.text}],
      })),
      generationConfig: {maxOutputTokens:250},
    };
    let lastTransientError: Error | undefined;
    // Keep retries global to the model chain so fallback cannot multiply attempts without bound.
    let retriesRemaining = 2;
    let retrySequence = 0;
    let rateLimitRetryUsed = false;
    for (const model of models) {
      signal.throwIfAborted();
      this.reserve();
      const generate = () => google("/" + model + ":generateContent", key, signal, body);
      let result = await generate();
      let codes = result.ok ? [] : await safeErrorCodes(result);
      const canRetry = () =>
        retryableServerStatuses.has(result.status) ||
        (result.status === 429 && codes.includes("RATE_LIMIT_EXCEEDED") && !rateLimitRetryUsed);
      while (retriesRemaining > 0 && canRetry()) {
        const delayMs = Math.round(500 * 2 ** retrySequence * (0.5 + Math.random()));
        await new Promise<void>((resolve, reject) => {
          const cancel = () => { clearTimeout(timer); reject(new Error("Request canceled.")); };
          const timer = setTimeout(() => { signal.removeEventListener("abort", cancel); resolve(); }, delayMs);
          if (signal.aborted) cancel();
          else signal.addEventListener("abort", cancel, {once:true});
        });
        signal.throwIfAborted();
        if (result.status === 429) rateLimitRetryUsed = true;
        this.reserve();
        result = await generate();
        codes = result.ok ? [] : await safeErrorCodes(result);
        retriesRemaining--;
        retrySequence++;
      }
      if (result.status === 404 || codes.includes("MODEL_NOT_FOUND") || codes.includes("NOT_FOUND")) continue;
      if (result.status === 429 && this.connected) this.quotaStopped = true;
      if (!result.ok) {
        const error = failure(result.status, model, codes);
        if (retryableServerStatuses.has(result.status)) {
          lastTransientError = error;
          continue;
        }
        throw error;
      }

      const payload: unknown = await result.json().catch(() => null);
      const candidates = isRecord(payload) && Array.isArray(payload.candidates) ? payload.candidates : [];
      const candidate = candidates[0];
      const parts = isRecord(candidate) && isRecord(candidate.content) && Array.isArray(candidate.content.parts)
        ? candidate.content.parts
        : [];
      const text = parts
        .flatMap(part => isRecord(part) && !part.thought && typeof part.text === "string" ? [part.text] : [])
        .join("")
        .trim();
      const finishReason = isRecord(candidate) ? candidate.finishReason : undefined;
      const promptFeedback = isRecord(payload) && isRecord(payload.promptFeedback) ? payload.promptFeedback : undefined;
      if (!text) {
        const blocked = ["SAFETY", "BLOCKLIST", "PROHIBITED_CONTENT"].includes(String(finishReason)) ||
          Boolean(promptFeedback?.blockReason);
        throw new Error(blocked ? "Google blocked this reply. Try a different question or switch to demo." : "Google returned no patient reply. Retry or switch to demo.");
      }
      signal.throwIfAborted();
      return {text,isMock:false,modelUsed:model};
    }
    if (lastTransientError) throw lastTransientError;
    throw new Error("Google returned HTTP 404 for all configured Gemini models.");
  }
}
