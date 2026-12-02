import assert from "node:assert/strict";
import { it } from "node:test";
import { PersonalGeminiSession } from "../src/frontend/byok";
import { recentConversation } from "../src/frontend/recentConversation";
import { validateChatRequest } from "../src/backend/chatValidation";
import { PATIENTS } from "../src/db/patients";
import type { ChatMessage } from "../src/backend/chatService";

const generated = () => Response.json({candidates:[{content:{parts:[{text:"Hello doctor."}]}}]});
const question: ChatMessage[] = [{sender:"doctor", text:"Kb se ho rha h?"}];
for (const status of [401, 403, 429]) {
  it("preserves the turn after HTTP " + status + " without automatic retries", async t => {
    const session = new PersonalGeminiSession();
    let requests = 0;
    t.mock.method(globalThis, "fetch", async () => ++requests === 1 ? generated() : new Response(null,{status}));
    await session.connect("synthetic", new AbortController().signal,PATIENTS[0]);
    await assert.rejects(session.reply(PATIENTS[0], question, new AbortController().signal));
    assert.equal(requests, 2);
    assert.equal(question[0].text, "Kb se ho rha h?");
  });
}
it("recovers from a transient gateway error and reports an empty reply", async t => {
  const session = new PersonalGeminiSession(), signal = new AbortController().signal;
  const responses = [generated(), new Response(null,{status:503}), Response.json({candidates:[]})];
  t.mock.method(globalThis, "fetch", async () => responses.shift());
  await session.connect("synthetic", signal,PATIENTS[0]);
  await assert.rejects(session.reply(PATIENTS[0],question,signal), /no patient reply/);
  assert.equal(session.attemptCount,3);
});
it("retries an overloaded model with jitter, then uses the configured fallback", async t => {
  const session = new PersonalGeminiSession();
  const signal = new AbortController().signal;
  const requests: string[] = [];
  t.mock.method(Math, "random", () => 0.5);
  t.mock.method(globalThis, "fetch", async (input: string) => {
    requests.push(input);
    return requests.length <= 3 ? new Response(null,{status:503}) : generated();
  });

  const reply = await session.connect("synthetic",signal,PATIENTS[0]);

  assert.equal(reply.isMock,false);
  assert.equal(session.attemptCount,4);
  assert.notEqual(new URL(requests[0]).pathname,new URL(requests[3]).pathname);
  assert.equal(session.connected,true);
});
it("stops after the bounded retry budget and reports the provider outage", async t => {
  const session = new PersonalGeminiSession();
  let requests = 0;
  t.mock.method(Math,"random",() => 0);
  t.mock.method(globalThis,"fetch",async () => {
    requests++;
    return new Response(null,{status:503});
  });

  await assert.rejects(
    session.connect("synthetic",new AbortController().signal,PATIENTS[0]),
    /temporarily unavailable or overloaded/,
  );
  assert.equal(requests,6);
  assert.equal(session.attemptCount,6);
  assert.equal(session.connected,false);
});
it("retries HTTP 500 failures only within the shared fallback budget", async t => {
  const session = new PersonalGeminiSession();
  const signal = new AbortController().signal;
  let requests = 0;
  t.mock.method(Math,"random",() => 0);
  t.mock.method(globalThis,"fetch",async () => {
    requests++;
    return requests === 1 ? generated() : new Response(null,{status:500});
  });
  await session.connect("synthetic",signal,PATIENTS[0]);

  await assert.rejects(
    session.reply(PATIENTS[0],question,signal),
    /temporarily unavailable or overloaded/,
  );
  assert.equal(requests,7);
  assert.equal(session.attemptCount,7);
});
it("distinguishes safe provider error categories without exposing provider messages", async t => {
  const cases = [
    {status:401, body:{error:{status:"UNAUTHENTICATED",message:"private details"}}, expected:/rejected the API key/, requests:1},
    {status:403, body:{error:{status:"PERMISSION_DENIED",message:"private details"}}, expected:/denied this project's access/, requests:1},
    {status:403, body:{error:{status:"PERMISSION_DENIED",details:[{reason:"API_KEY_HTTP_REFERRER_BLOCKED"}]}}, expected:/website\/referrer restrictions/, requests:1},
    {status:400, body:{error:{status:"INVALID_ARGUMENT",message:"private details"}}, expected:/request format/, requests:1},
    {status:429, body:{error:{status:"QUOTA_EXCEEDED",message:"private details"}}, expected:/quota or rate limit/, requests:1},
    {status:429, body:{error:{status:"RATE_LIMIT_EXCEEDED",message:"private details"}}, expected:/rate-limiting/, requests:2},
  ];
  let selected = cases[0];
  let requests = 0;
  t.mock.method(Math, "random", () => 0.5);
  t.mock.method(globalThis, "fetch", async () => {
    requests++;
    return Response.json(selected.body,{status:selected.status});
  });

  for (const testCase of cases) {
    selected = testCase;
    requests = 0;
    const session = new PersonalGeminiSession();
    await assert.rejects(
      session.connect("synthetic",new AbortController().signal,PATIENTS[0]),
      error => {
        assert.match(String(error),testCase.expected);
        assert.doesNotMatch(String(error),/private details/);
        return true;
      },
    );
    assert.equal(requests,testCase.requests);
  }
});
it("reports a network failure without silently switching modes or retrying", async t => {
  let requests = 0;
  t.mock.method(globalThis,"fetch",async () => {
    requests++;
    throw new TypeError("private transport detail");
  });
  const session = new PersonalGeminiSession();

  await assert.rejects(
    session.connect("synthetic",new AbortController().signal,PATIENTS[0]),
    error => {
      assert.match(String(error),/Google could not be reached/);
      assert.doesNotMatch(String(error),/private transport detail/);
      return true;
    },
  );
  assert.equal(requests,1);
  assert.equal(session.connected,false);
});
it("reports blocked generation feedback as a safety block", async t => {
  const session = new PersonalGeminiSession();
  t.mock.method(globalThis,"fetch",async () => Response.json({
    candidates:[],
    promptFeedback:{blockReason:"SAFETY"},
  }));
  await assert.rejects(
    session.connect("synthetic",new AbortController().signal,PATIENTS[0]),
    /Google blocked this reply/,
  );
  assert.equal(session.connected,false);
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
it("keeps a 31st doctor turn valid after 30 completed exchanges", () => {
  const patient = PATIENTS[0];
  const transcript: ChatMessage[] = [];
  for (let turn = 0; turn < 30; turn++) {
    transcript.push({sender:"doctor",text:`Question ${turn + 1}?`});
    transcript.push({sender:"patient",text:`Answer ${turn + 1}.`});
  }
  const context = recentConversation([
    ...transcript,
    {sender:"doctor",text:"One more follow-up?"},
  ]);

  assert.equal(context.length,61);
  assert.equal(transcript.length,60);
  assert.equal(context[0].text,"Question 1?");
  assert.equal(context.at(-1)?.text,"One more follow-up?");
  validateChatRequest({mode:"live",patientId:patient.id,messages:context},PATIENTS);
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
  await assert.rejects(session.connect("fixture",signal,PATIENTS[0]), /timed out/);
  assert.equal(session.connected,false);
  transport.mock.restore();
  t.mock.method(globalThis,"fetch",async () => generated());
  await session.connect("replacement-fixture",signal,PATIENTS[0]);
  assert.equal(session.connected,true);
});
it("refuses to connect on model metadata without generated text", async t => {
  const session = new PersonalGeminiSession();
  t.mock.method(globalThis,"fetch",async () => Response.json({models:[{name:"models/other"}]}));
  await assert.rejects(session.connect("fixture",new AbortController().signal,PATIENTS[0]), /no patient reply/);
  assert.equal(session.connected,false);
});
