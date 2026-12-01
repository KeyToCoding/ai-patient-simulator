import {
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import type { Patient } from "@/db/patients";
export { GEMINI_MODEL_FALLBACKS } from "./patientPrompt";
import { GEMINI_MODEL_FALLBACKS, createSystemInstruction } from "./patientPrompt";
import { getMockResponse } from "./mockService";


export type ChatMode = "mock" | "live";

export interface ChatMessage {
  sender: "doctor" | "patient";
  text: string;
}

export interface ChatRequestParams {
  mode: ChatMode;
  messages: ChatMessage[];
  patient: Patient;
  apiKey?: string;
  signal?: AbortSignal;
  reserveAttempt?: () => Promise<void>;
}

export interface ChatResponseResult {
  text: string;
  isMock: boolean;
  modelUsed?: string;
}

export type ChatServiceErrorCode =
  | "invalid_request"
  | "missing_credentials"
  | "provider_auth"
  | "rate_limited"
  | "provider_timeout"
  | "provider_unavailable"
  | "provider_error"
  | "empty_response"
  | "aborted";

export class ChatServiceError extends Error {
  constructor(
    readonly code: ChatServiceErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ChatServiceError";
  }
}

export interface ChatProvider {
  generateContent(
    params: GenerateContentParameters,
  ): Promise<GenerateContentResponse>;
}

export type ChatProviderFactory = (apiKey: string) => ChatProvider;

const REQUEST_TIMEOUT_MS = 20_000;

const createGoogleProvider: ChatProviderFactory = (apiKey) => {
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: REQUEST_TIMEOUT_MS, retryOptions: { attempts: 1 } },
  });

  return {
    generateContent: (params) => client.models.generateContent(params),
  };
};

function isModelUnavailable(error: unknown): boolean {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number(error.status)
      : undefined;
  const message = error instanceof Error ? error.message : String(error);

  return (
    status === 404 || (status !== 429 && status !== 401 && status !== 403 &&
    /(?:model|model id).{0,80}(?:not found|not supported|unavailable)|(?:unsupported|unknown).{0,80}model/i.test(
      message,
    ))
  );
}

function mapProviderError(error: unknown): ChatServiceError {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number(error.status)
      : undefined;
  const name = error instanceof Error ? error.name : "";

  if (name === "AbortError") {
    return new ChatServiceError("aborted", "The consultation request was canceled.");
  }
  if (status === 401 || status === 403) {
    return new ChatServiceError(
      "provider_auth",
      "Gemini rejected the server credentials. Check the server configuration.",
    );
  }
  if (status === 429) {
    return new ChatServiceError(
      "rate_limited",
      "Gemini is temporarily rate-limiting requests. Wait before trying again.",
    );
  }
  if (status === 408 || status === 504 || /timeout|timed out/i.test(name)) {
    return new ChatServiceError(
      "provider_timeout",
      "Gemini did not respond in time. Try again.",
    );
  }

  return new ChatServiceError(
    "provider_error",
    "Gemini could not complete the consultation. Try again later.",
  );
}

async function waitForMockDelay(
  delayMs: number,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) {
    throw new ChatServiceError("aborted", "The consultation request was canceled.");
  }
  if (delayMs <= 0) return;

  await new Promise<void>((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      reject(new ChatServiceError("aborted", "The consultation request was canceled."));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }, delayMs);
    signal?.addEventListener("abort", cancel, { once: true });
    if (signal?.aborted) cancel();
  });
}

export async function processChatRequest(
  params: ChatRequestParams,
  options: {
    createProvider?: ChatProviderFactory;
    mockDelayMs?: number;
  } = {},
): Promise<ChatResponseResult> {
  const { mode, messages, patient, apiKey, signal } = params;
  const lastMessage = messages.at(-1);
  if (!lastMessage || lastMessage.sender !== "doctor" || !lastMessage.text.trim()) {
    throw new ChatServiceError("invalid_request", "A doctor message is required.");
  }
  if (signal?.aborted) {
    throw new ChatServiceError("aborted", "The consultation request was canceled.");
  }

  if (mode === "mock") {
    const text = getMockResponse(messages, patient);
    await waitForMockDelay(options.mockDelayMs ?? 500, signal);
    return { text, isMock: true };
  }

  if (mode !== "live") {
    throw new ChatServiceError("invalid_request", "Select a valid consultation mode.");
  }
  if (!apiKey) {
    throw new ChatServiceError(
      "missing_credentials",
      "Live mode is unavailable because GEMINI_API_KEY is not configured on the server.",
    );
  }

  const provider = (options.createProvider ?? createGoogleProvider)(apiKey);
  const contents: GenerateContentParameters["contents"] = messages.map((message) => ({
    role: message.sender === "doctor" ? "user" : "model",
    parts: [{ text: message.text }],
  }));
  const systemInstruction = createSystemInstruction(patient);
  let lastModelError: unknown;

  for (const model of GEMINI_MODEL_FALLBACKS) {
    await params.reserveAttempt?.();
    try {
      const response = await provider.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          maxOutputTokens: 250,
          automaticContinuation: false,
          abortSignal: signal,
        },
      });
      const text = response.text?.trim();
      if (!text) {
        throw new ChatServiceError(
          "empty_response",
          "Gemini returned an empty response. Try again.",
        );
      }
      return { text, isMock: false, modelUsed: model };
    } catch (error) {
      if (error instanceof ChatServiceError) throw error;
      if (signal?.aborted) {
        throw new ChatServiceError("aborted", "The consultation request was canceled.");
      }
      if (!isModelUnavailable(error)) {
        throw mapProviderError(error);
      }
      lastModelError = error;
    }
  }

  if (lastModelError) {
    throw new ChatServiceError(
      "provider_unavailable",
      "No configured Gemini model is currently available for this API key.",
    );
  }
  throw new ChatServiceError(
    "provider_unavailable",
    "Gemini could not complete the consultation.",
  );
}
