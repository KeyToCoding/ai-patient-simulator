import { authorizePilot, pilotConfigured } from "@/backend/livePilot";
import { PATIENTS } from "@/db/patients";
import {
  ChatServiceError,
  processChatRequest,
  type ChatRequestParams,
  type ChatResponseResult,
} from "@/backend/chatService";
import {
  ChatRequestError,
  readJsonBody,
  validateChatRequest,
} from "@/backend/chatValidation";

type ChatProcessor = (
  params: ChatRequestParams,
) => Promise<ChatResponseResult>;

interface ChatHandlerDependencies {
  isLiveModeEnabled: () => boolean;
  getApiKey: () => string | undefined;
  processRequest: ChatProcessor;
}

export function isLiveModeEnabled(
  configuredValue = process.env.GEMINI_LIVE_ENABLED,
): boolean {
  return configuredValue === "true";
}

function jsonResponse(
  body: object,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function serviceErrorResponse(error: ChatServiceError): Response {
  const statuses: Record<ChatServiceError["code"], number> = {
    invalid_request: 400,
    missing_credentials: 503,
    provider_auth: 502,
    rate_limited: 429,
    provider_timeout: 504,
    provider_unavailable: 503,
    provider_error: 502,
    empty_response: 502,
    aborted: 499,
  };

  return jsonResponse(
    { error: error.message, code: error.code },
    statuses[error.code],
  );
}

export function createChatPostHandler(
  dependencies: ChatHandlerDependencies = {
    isLiveModeEnabled: () => isLiveModeEnabled() && pilotConfigured(),
    getApiKey: () => process.env.GEMINI_API_KEY,
    processRequest: processChatRequest,
  },
): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      const body = await readJsonBody(request);
      const validated = validateChatRequest(body, PATIENTS);

      if (
        validated.mode === "live" &&
        !dependencies.isLiveModeEnabled()
      ) {
        return jsonResponse(
          {
            error: "Live Gemini mode is disabled by server configuration.",
            code: "live_mode_disabled",
          },
          503,
        );
      }

      const apiKey =
        validated.mode === "live" ? dependencies.getApiKey() : undefined;

      if (validated.mode === "live" && !apiKey) {
        return jsonResponse(
          {
            error: "Live mode is unavailable because GEMINI_API_KEY is not configured on the server.",
            code: "missing_credentials",
          },
          503,
        );
      }

      const reserveAttempt = validated.mode === "live" ? authorizePilot(request) : undefined;
      const result = await dependencies.processRequest({
        reserveAttempt,
        ...validated,
        apiKey,
        signal: request.signal,
      });

      return jsonResponse(result);
    } catch (error) {
      if (error instanceof ChatRequestError) {
        return jsonResponse(
          { error: error.message, code: error.code },
          error.status,
        );
      }
      if (error instanceof ChatServiceError) {
        return serviceErrorResponse(error);
      }
      return jsonResponse(
        {
          error: "The consultation could not be completed. Try again later.",
          code: "internal_error",
        },
        500,
      );
    }
  };
}

export function GET(): Response {
  return jsonResponse({
    liveModeEnabled: isLiveModeEnabled() && pilotConfigured(),
  });
}

export const POST = createChatPostHandler();

