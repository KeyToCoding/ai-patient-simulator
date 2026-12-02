import { createSystemInstruction, GEMINI_MODEL_FALLBACKS } from "../backend/patientPrompt";
import { validateChatRequest } from "../backend/chatValidation";
import type { Patient } from "../db/patients";
import type { ChatMessage } from "../backend/chatService";

const endpoint = "https://generativelanguage.googleapis.com/v1beta/models";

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

function failure(status: number): Error {
  if (status === 429) return new Error("Google reported a quota limit. Requests stopped. Check your project quota before reconnecting.");
  if ([400,401,403].includes(status)) return new Error("Google rejected the request. Check the key, API restrictions and project access.");
  return new Error("Google could not complete the request (HTTP " + status + "). Retry your saved message later.");
}

// One instance per tab. Count validation and each model attempt, even if canceled.
export class PersonalGeminiSession {
  private key = "";
  private attempts = 0;
  private quotaStopped = false;
  private models: string[] = [];
  get model() { return this.models[0]; }
  clear() { this.key = ""; this.models = []; this.quotaStopped = false; }
  get connected() { return Boolean(this.key); }
  get attemptCount() { return this.attempts; }

  private reserve() {
    if (this.quotaStopped) throw new Error("Quota usage limit reached. Disconnect before validating another key.");
    if (this.attempts >= 60) throw new Error("This tab has used its 60 Gemini attempts. You can finish the report or switch to demo.");
    this.attempts++;
  }

  async connect(key: string, signal: AbortSignal) {
    if (!key || key.length > 512 || /\s/u.test(key)) throw new Error("Enter a valid Gemini API key.");
    this.reserve();
    const result = await google("?pageSize=1000", key, signal);
    if (!result.ok) throw failure(result.status);
    const metadata = await result.json();
    if (!Array.isArray(metadata.models) || !metadata.models.length) throw new Error("Google returned no accessible models.");
    signal.throwIfAborted();
    const available = GEMINI_MODEL_FALLBACKS.filter(model =>
      metadata.models.some((entry: {name?: string; supportedGenerationMethods?: string[]}) =>
        entry.name === "models/" + model && entry.supportedGenerationMethods?.includes("generateContent")));
    if (!available.length) throw new Error("Your project has no supported Gemini chat model. Check project access or use the demo.");
    this.models = available;
    this.key = key;
  }

  async reply(patient: Patient, messages: ChatMessage[], signal: AbortSignal) {
    if (!this.connected) throw new Error("Reconnect your Gemini key in Settings.");
    const checked = validateChatRequest({mode:"live", patientId:patient.id, messages}, [patient]);
    const body = {
      systemInstruction: {parts: [{text: createSystemInstruction(patient)}]},
      contents: checked.messages.map(m => ({
        role: m.sender === "doctor" ? "user" : "model", parts: [{text:m.text}],
      })),
      generationConfig: {maxOutputTokens:250},
    };
    for (const model of this.models) {
      signal.throwIfAborted();
      this.reserve();
      const generate = () => google("/" + model + ":generateContent", this.key, signal, body);
      let result = await generate();
      // Retry explicit transient service failures only. Ambiguous delivery is user-retried.
      for (let retry = 0; retry < 2 && [502, 503, 504].includes(result.status); retry++) {
        await new Promise<void>((resolve, reject) => {
          const cancel = () => { clearTimeout(timer); reject(new Error("Request canceled.")); };
          const timer = setTimeout(() => { signal.removeEventListener("abort", cancel); resolve(); }, 300 * 2 ** retry);
          if (signal.aborted) cancel();
          else signal.addEventListener("abort", cancel, {once:true});
        });
        signal.throwIfAborted();
        this.reserve();
        result = await generate();
      }
      if (result.status === 404) continue;
      if (result.status === 429) this.quotaStopped = true;
      if (!result.ok) throw failure(result.status);
      const candidate = (await result.json()).candidates?.[0];
      const parts: {text?:string; thought?:boolean}[] = candidate?.content?.parts ?? [];
      const text = parts.filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("").trim();
      if (!text) throw new Error(candidate?.finishReason === "SAFETY" ? "Google blocked this reply. Try a different question or switch to demo." : "Google returned no patient reply. Retry or switch to demo.");
      signal.throwIfAborted();
      this.models = [model, ...this.models.filter(other => other !== model)];
      return {text,isMock:false,modelUsed:model};
    }
    throw new Error("Your project could not use either configured Gemini model.");
  }
}
