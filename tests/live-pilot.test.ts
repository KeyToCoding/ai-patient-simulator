import assert from "node:assert/strict";
import { it } from "node:test";
import { createHash } from "node:crypto";
import { authorizePilot } from "../src/backend/livePilot";
import { processChatRequest } from "../src/backend/chatService";
import { PATIENTS } from "../src/db/patients";

it("requires a pilot invitation and fails closed on exhausted or unavailable quota", async t => {
  const invite = "test-only-invitation-for-this-unit-test";
  const previous = process.env.PILOT_INVITE_SHA256;
  process.env.PILOT_INVITE_SHA256 = createHash("sha256").update(invite).digest("hex");
  t.after(() => { if (previous) process.env.PILOT_INVITE_SHA256 = previous; else delete process.env.PILOT_INVITE_SHA256; });
  assert.throws(() => authorizePilot(new Request("https://example.test")), /invitation/);
  const reserve = authorizePilot(new Request("https://example.test", {headers:{Authorization: "Bearer " + invite}}));
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({result:0}));
  await assert.rejects(reserve, /request limit/);
  mock.mock.mockImplementation(async () => Response.json({error: "store unavailable"}));
  await assert.rejects(reserve, /unavailable/);
});

it("requires another reservation before a fallback model can run", async () => {
  let attempts = 0, reservations = 0;
  await assert.rejects(processChatRequest({
    mode:"live",patient:PATIENTS[0],apiKey:"fake",messages:[{sender:"doctor",text:"Hi"}],
    reserveAttempt:async () => { if (++reservations > 1) throw Error("Quota exhausted"); },
  },{createProvider:() => ({generateContent:async () => { attempts++; throw Object.assign(Error("Model not found"),{status:404}); }})}),/Quota exhausted/);
  assert.equal(reservations,2);
  assert.equal(attempts,1);
});
