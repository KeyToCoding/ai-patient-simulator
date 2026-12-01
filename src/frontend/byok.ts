import { createSystemInstruction, GEMINI_MODEL_FALLBACKS } from "../backend/patientPrompt";
import { validateChatRequest } from "../backend/chatValidation";
import type { Patient } from "../db/patients";
import type { ChatMessage } from "../backend/chatService";

const endpoint = "https://generativelanguage.googleapis.com/v1beta/models";

// The user's browser sends this credential only to Google's fixed HTTPS origin.
async function google(path: string, key: string, signal: AbortSignal, body?: object) {
  try {
    return await fetch(endpoint + path, {
      method: body ? "POST" : "GET", mode: "cors", credentials: "omit",
      redirect: "error", cache: "no-store", referrerPolicy: "no-referrer",
      signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
      headers: { "x-goog-api-key": key, ...(body && {"Content-Type": "application/json"}) },
      ...(body && {body: JSON.stringify(body)}),
    });
  } catch {
    throw new Error(signal.aborted ? "Request canceled." : "Google could not be reached. Check the connection and try again.");
  }
}

function failure(status: number): Error {
  if (status === 429) return new Error("Google reported a quota limit. Requests stopped. Check your project quota before reconnecting.");
  if ([400,401,403].includes(status)) return new Error("Google rejected the request. Check the key, API restrictions and project access.");
  return new Error("Google could not complete the request.");
}

// One instance per tab. Count validation and each model attempt, even if canceled.
export class PersonalGeminiSession {
  private key = "";
  private attempts = 0;
  private quotaStopped = false;
  clear() { this.key = ""; }
  get connected() { return Boolean(this.key); }
  get attemptCount() { return this.attempts; }

  private reserve() {
    if (this.quotaStopped || this.attempts >= 60) throw new Error("This tab has reached its Gemini usage limit.");
    this.attempts++;
  }

  async connect(key: string, signal: AbortSignal) {
    if (!key || key.length > 512 || /\s/u.test(key)) throw new Error("Enter a valid Gemini API key.");
    this.reserve();
    const result = await google("?pageSize=1", key, signal);
    if (result.status === 429) this.quotaStopped = true;
    if (!result.ok) throw failure(result.status);
    const metadata = await result.json();
    if (!Array.isArray(metadata.models) || !metadata.models.length) throw new Error("Google returned no accessible models.");
    signal.throwIfAborted();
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
    for (const model of GEMINI_MODEL_FALLBACKS) {
      signal.throwIfAborted();
      this.reserve();
      const result = await google("/" + model + ":generateContent", this.key, signal, body);
      if (result.status === 404) continue;
      if (result.status === 429) this.quotaStopped = true;
      if (!result.ok) throw failure(result.status);
      const candidate = (await result.json()).candidates?.[0];
      const parts: {text?:string; thought?:boolean}[] = candidate?.content?.parts ?? [];
      const text = parts.filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("").trim();
      if (!text) throw new Error("Google returned no patient reply.");
      return {text,isMock:false,modelUsed:model};
    }
    throw new Error("Your project could not use either configured Gemini model.");
  }
}
