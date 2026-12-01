import { createHash, timingSafeEqual } from "node:crypto";
import { ChatRequestError } from "./chatValidation";

// Reserve before each provider attempt, across all instances. Failed attempts count.
// The lifetime counter has no expiry. A dedicated, persistent, non-evicting store
// is required for the pilot. No messages or patient identifiers enter the store.
export const RESERVE_PILOT_ATTEMPT = `
if tonumber(redis.call('GET', KEYS[1]) or '0') >= 60 then return 0 end
if tonumber(redis.call('GET', KEYS[2]) or '0') >= 6 then return 0 end
redis.call('INCR', KEYS[1])
if redis.call('INCR', KEYS[2]) == 1 then redis.call('EXPIRE', KEYS[2], 60) end
return 1`;

export function pilotConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && /^[0-9a-f]{64}$/.test(process.env.PILOT_INVITE_SHA256 ?? "") &&
    /^https:\/\//.test(process.env.UPSTASH_REDIS_REST_URL ?? "") && process.env.UPSTASH_REDIS_REST_TOKEN);
}

export function authorizePilot(request: Request): () => Promise<void> {
  const secret = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_-]{32,128})$/)?.[1];
  const expected = process.env.PILOT_INVITE_SHA256 ?? "";
  if (!secret || !/^[0-9a-f]{64}$/.test(expected) ||
      !timingSafeEqual(createHash("sha256").update(secret).digest(), Buffer.from(expected, "hex"))) {
    throw new ChatRequestError(403, "pilot_access_required", "Enter a valid pilot invitation in settings.");
  }
  return async () => {
    let result: unknown;
    try {
      const response = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
        method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(3000),
        headers: { Authorization: "Bearer " + process.env.UPSTASH_REDIS_REST_TOKEN, "Content-Type": "application/json" },
        body: JSON.stringify(["EVAL", RESERVE_PILOT_ATTEMPT, "2", "{patient-pilot}:total", "{patient-pilot}:minute"]),
      });
      if (response.ok) result = (await response.json()).result;
    } catch { /* Fail closed when reservation cannot be confirmed. */ }
    if (result === 0) throw new ChatRequestError(429, "pilot_limit", "The pilot request limit has been reached. Demo mode is available in settings.");
    if (result !== 1) throw new ChatRequestError(503, "pilot_unavailable", "The live quota service is unavailable. Demo mode is available in settings.");
  };
}
