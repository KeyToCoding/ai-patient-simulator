import assert from "node:assert/strict";
import { it } from "node:test";
import { PersonalGeminiSession } from "../src/frontend/byok";
import { PATIENTS } from "../src/db/patients";

it("isolates personal keys, validates without generation, and falls back only after a missing model", async t => {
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
    if (calls.length === 1) return Response.json({models:["gemini-3.8-flash","gemini-3.5-flash-lite"].map(m => ({name:"models/"+m,supportedGenerationMethods:["generateContent"]}))});
    if (calls.length === 2) return new Response(null,{status:404});
    const body=JSON.parse(String(init.body));
    assert.deepEqual(body.contents.map((c:{role:string})=>c.role),["user","model","user"]);
    assert.match(body.systemInstruction.parts[0].text,/Aarav Sharma/);
    return Response.json({candidates:[{content:{parts:[{text:"Private reasoning",thought:true},{text:"Test reply"}]}}]});
  });
  await session.connect(key,signal);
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
  t.mock.method(globalThis,"fetch",async()=>++n===1?Response.json({models:["gemini-3.8-flash","gemini-3.5-flash-lite"].map(m => ({name:"models/"+m,supportedGenerationMethods:["generateContent"]}))}):Response.json({error:"private provider detail"},{status:429}));
  const session=new PersonalGeminiSession(),signal=new AbortController().signal;
  await session.connect("test-budget-only",signal);
  const send=()=>session.reply(PATIENTS[0],[{sender:"doctor",text:"Hello"}],signal);
  await assert.rejects(send,/quota limit/);
  await assert.rejects(send,/usage limit/);
  assert.equal(n,2);
});
