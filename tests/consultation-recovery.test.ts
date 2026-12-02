import assert from "node:assert/strict";
import { it } from "node:test";
import { PersonalGeminiSession } from "../src/frontend/byok";
import { recentConversation } from "../src/frontend/recentConversation";
import { validateChatRequest } from "../src/backend/chatValidation";
import { PATIENTS } from "../src/db/patients";
import { GEMINI_MODEL_FALLBACKS } from "../src/backend/patientPrompt";
import type { ChatMessage } from "../src/backend/chatService";

const catalog = () => Response.json({models: GEMINI_MODEL_FALLBACKS.map(m => ({
  name: "models/" + m, supportedGenerationMethods: ["generateContent"],
}))});
const question: ChatMessage[] = [{sender:"doctor", text:"Kb se ho rha h?"}];
for (const status of [401, 403, 429, 500]) {
  it("preserves the turn after HTTP " + status + " without automatic retries", async t => {
    const session = new PersonalGeminiSession();
    let requests = 0;
    t.mock.method(globalThis, "fetch", async () => ++requests === 1 ? catalog() : new Response(null,{status}));
    await session.connect("synthetic", new AbortController().signal);
    await assert.rejects(session.reply(PATIENTS[0], question, new AbortController().signal));
    assert.equal(requests, 2);
    assert.equal(question[0].text, "Kb se ho rha h?");
  });
}
it("recovers from a transient gateway error and reports an empty reply", async t => {
  const session = new PersonalGeminiSession(), signal = new AbortController().signal;
  const responses = [catalog(), new Response(null,{status:503}), Response.json({candidates:[]})];
  t.mock.method(globalThis, "fetch", async () => responses.shift());
  await session.connect("synthetic", signal);
  await assert.rejects(session.reply(PATIENTS[0],question,signal), /no patient reply/);
  assert.equal(session.attemptCount,3);
});
it("keeps full reports while bounding 30-turn English and Hindi consultations for every patient", () => {
  for (const patient of PATIENTS) {
    const transcript: ChatMessage[] = [];
    for (let turn = 0; turn < 30; turn++) {
      transcript.push({sender:"doctor",text:("अभी कैसा लग रहा है? How are you feeling? ").repeat(40)});
      const messages = recentConversation(transcript);
      assert.equal(messages[0].sender,"doctor");
      assert.equal(messages.at(-1)?.text,transcript.at(-1)?.text);
      validateChatRequest({mode:"live", patientId:patient.id, messages},[patient]);
      transcript.push({sender:"patient",text:"ठीक है डॉक्टर।".repeat(40)});
    }
    assert.equal(transcript.length,60);
  }
});
it("bounds a stalled connection and accepts a replacement key after timeout", async t => {
  const session = new PersonalGeminiSession(), signal = new AbortController().signal;
  const deadline = new AbortController();
  t.mock.method(AbortSignal, "timeout", (ms: number) => { assert.equal(ms,20_000); return deadline.signal; });
  const transport = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    return new Promise<Response>((_resolve,reject) => {
      init.signal?.addEventListener("abort", () => reject(new Error("Timeout")), {once:true});
      deadline.abort();
    });
  });
  await assert.rejects(session.connect("fixture",signal), /timed out/);
  assert.equal(session.connected,false);
  transport.mock.restore();
  t.mock.method(globalThis,"fetch",async () => catalog());
  await session.connect("replacement-fixture",signal);
  assert.equal(session.connected,true);
});
it("rejects a project without an available generation model", async t => {
  const session = new PersonalGeminiSession();
  t.mock.method(globalThis,"fetch",async () => Response.json({models:[{name:"models/other"}]}));
  await assert.rejects(session.connect("fixture",new AbortController().signal), /no supported/);
  assert.equal(session.connected,false);
});
