import type { Patient } from "@/db/patients";
import type { ChatMessage, ChatMode } from "./chatService";

export const MAX_CHAT_REQUEST_BYTES = 64 * 1024;
const MAX_MESSAGES = 80;
const MAX_MESSAGE_LENGTH = 4_000;
const MAX_CONVERSATION_LENGTH = 32_000;

export class ChatRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ChatRequestError";
  }
}

export interface ValidatedChatRequest {
  mode: ChatMode;
  patient: Patient;
  messages: ChatMessage[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function readJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    throw new ChatRequestError(415, "unsupported_media_type", "Send a JSON request.");
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/u.test(contentLength) && Number(contentLength) > MAX_CHAT_REQUEST_BYTES) {
    throw new ChatRequestError(413, "request_too_large", "The consultation request is too large.");
  }

  if (!request.body) {
    throw new ChatRequestError(400, "invalid_json", "The request body must contain JSON.");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_CHAT_REQUEST_BYTES) {
      await reader.cancel();
      throw new ChatRequestError(413, "request_too_large", "The consultation request is too large.");
    }
    chunks.push(value);
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)) as unknown;
  } catch {
    throw new ChatRequestError(400, "invalid_json", "The request body contains invalid JSON.");
  }
}

export function validateChatRequest(
  body: unknown,
  patients: Patient[],
): ValidatedChatRequest {
  if (!isRecord(body)) {
    throw new ChatRequestError(400, "invalid_request", "The request body must be an object.");
  }

  if (body.mode !== "mock" && body.mode !== "live") {
    throw new ChatRequestError(400, "invalid_mode", "Select mock or live mode.");
  }
  if (typeof body.patientId !== "string") {
    throw new ChatRequestError(400, "invalid_patient", "Select a valid patient case.");
  }
  const patient = patients.find((candidate) => candidate.id === body.patientId);
  if (!patient) {
    throw new ChatRequestError(400, "invalid_patient", "Select a valid patient case.");
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) {
    throw new ChatRequestError(400, "invalid_messages", "The consultation message list is invalid.");
  }

  let totalLength = 0;
  const messages: ChatMessage[] = [];
  for (const message of body.messages) {
    if (!isRecord(message) || (message.sender !== "doctor" && message.sender !== "patient")) {
      throw new ChatRequestError(400, "invalid_message", "A consultation message has an invalid speaker.");
    }
    if (typeof message.text !== "string" || !message.text.trim()) {
      throw new ChatRequestError(400, "invalid_message", "Consultation messages cannot be empty.");
    }
    if (message.text.length > MAX_MESSAGE_LENGTH) {
      throw new ChatRequestError(413, "message_too_large", "A consultation message is too long.");
    }
    totalLength += message.text.length;
    if (totalLength > MAX_CONVERSATION_LENGTH) {
      throw new ChatRequestError(413, "conversation_too_large", "The consultation transcript is too large.");
    }
    messages.push({ sender: message.sender, text: message.text });
  }

  if (messages[messages.length - 1].sender !== "doctor") {
    throw new ChatRequestError(400, "invalid_turn", "The latest consultation message must be from the doctor.");
  }

  return {
    mode: body.mode,
    patient,
    messages,
  };
}
