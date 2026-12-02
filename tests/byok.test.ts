import assert from "node:assert/strict";
import { it } from "node:test";
import { PersonalGeminiSession } from "../src/frontend/byok";
import { PATIENTS } from "../src/db/patients";

it("isolates personal keys, activates only after generation, and falls back only after a missing model", async t => {
  const session = new PersonalGeminiSession();
  const calls:string[] = [];
  const key = "fake-personal-test-only";
  const signal = new AbortController().signal;
  t.mock.method(globalThis,"fetch", async (input:string, init:RequestInit) => {
    const url = new URL(input);
    assert.equal(url.origin,"https://generativelanguage.googleapis.com");
    assert.ok(!input.includes(key) && !String(init.body).includes(key));
    assert.equal(new Headers(init.headers).get("x-goog-api-key"),key);
    assert.equal(init.redirect,"error");
    assert.equal(init.cache,"no-store");
    calls.push(input);
    if (calls.length === 1) return new Response(null,{status:404});
    const body=JSON.parse(String(init.body));
    assert.deepEqual(body.contents.map((c:{role:string})=>c.role),calls.length === 2 ? ["user"] : ["user","model","user"]);
    assert.match(body.systemInstruction.parts[0].text,/Aarav Sharma/);
    return Response.json({candidates:[{content:{parts:[{text:"Private reasoning",thought:true},{text:"Test reply"}]}}]});
  });
  const aarav = PATIENTS.find(p=>p.id==="aarav")!;
  assert.equal((await session.connect(key,signal,aarav)).text,"Test reply");
  assert.equal(new PersonalGeminiSession().connected,false);
  const patient = PATIENTS.find(p=>p.id==="aarav")!;
  const r=await session.reply(patient,[{sender:"doctor",text:"Hi"},{sender:"patient",text:"Hello"},{sender:"doctor",text:"Ky hua?"}],signal);
  assert.equal(r.text,"Test reply");
  assert.equal(r.isMock,false);
  assert.equal(calls.length,3);
  session.clear();
  await assert.rejects(session.reply(patient,[],signal),/Reconnect/);
});

it("stops requests on quota exhaustion and suppresses provider error content",async t=>{
  let n=0;
  t.mock.method(globalThis,"fetch",async()=>++n===1?Response.json({candidates:[{content:{parts:[{text:"Hello"}]}}]}):Response.json({error:"private provider detail"},{status:429}));
  const session=new PersonalGeminiSession(),signal=new AbortController().signal;
  await session.connect("test-budget-only",signal,PATIENTS[0]);
  const send=()=>session.reply(PATIENTS[0],[{sender:"doctor",text:"Hello"}],signal);
  await assert.rejects(send,/quota or rate limit/);
  await assert.rejects(send,/usage limit/);
  assert.equal(n,2);
});

it("preserves only the attempt count across same-tab reloads and enforces its cap", async t => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {sessionStorage: storage},
  });
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  });

  let requests = 0;
  t.mock.method(globalThis, "fetch", async () => {
    requests++;
    return Response.json({candidates: [{content: {parts: [{text: "Test reply"}]}}]});
  });

  const first = new PersonalGeminiSession();
  await first.connect("fake-personal-test-only", new AbortController().signal, PATIENTS[0]);
  assert.equal(first.attemptCount, 1);
  assert.deepEqual([...values.entries()], [["ai-patient-simulator.gemini-attempts", "1"]]);

  const restored = new PersonalGeminiSession();
  assert.equal(restored.attemptCount, 1);
  values.set("ai-patient-simulator.gemini-attempts", "60");
  const capped = new PersonalGeminiSession();
  assert.equal(capped.attemptCount, 60);
  await assert.rejects(
    capped.connect("fake-personal-test-only", new AbortController().signal, PATIENTS[0]),
    /used its 60 Gemini attempts/,
  );
  assert.equal(requests, 1);
});

it("does not send a provider request when tab-scoped attempt tracking is unavailable", async t => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {sessionStorage: {getItem: () => { throw new Error("storage blocked"); }}},
  });
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  });

  let requests = 0;
  t.mock.method(globalThis, "fetch", async () => {
    requests++;
    return Response.json({candidates: [{content: {parts: [{text: "Test reply"}]}}]});
  });
  const session = new PersonalGeminiSession();
  await assert.rejects(
    session.connect("fake-personal-test-only", new AbortController().signal, PATIENTS[0]),
    /Enable session storage before connecting/,
  );
  assert.equal(requests, 0);
});
