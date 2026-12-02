import assert from "node:assert/strict";
import { it } from "node:test";
import { PATIENTS } from "../src/db/patients";
import { processChatRequest, type ChatMessage } from "../src/backend/chatService";

const anchors: Record<string, [RegExp, RegExp]> = {
  jane: [/blood.*pee/i, /सुबह/], aarav: [/chest/i, /घंटा/],
  arjun: [/cough/i, /तीन हफ्ते/], rohan: [/eyes.*yellow/i, /दो हफ्ते/],
  sai: [/stream.*weak/i, /छह महीने/], vikram: [/right.*back/i, /अचानक/],
  ananya: [/tired/i, /तीन महीने/], diya: [/thirsty/i, /छह हफ्ते/],
  priya: [/burns.*pee/i, /दो दिन/], ishita: [/left arm and leg/i, /दो घंटे/],
  meera: [/both.*knees/i, /पाँच साल/], aditya: [/short of breath/i, /छह महीने/],
  kavya: [/right side.*belly/i, /एक घंटे बाद/], rahul: [/right big toe/i, /आधी रात/],
  sneha: [/burning.*belly/i, /चार हफ्ते/],
};

function interview(id: string) {
  const patient = PATIENTS.find(p => p.id === id)!;
  const messages: ChatMessage[] = [];
  return async function ask(text: string) {
    messages.push({ sender: "doctor", text });
    const result = await processChatRequest({ mode: "mock", patient, messages }, { mockDelayMs: 0 });
    assert.equal(result.isMock, true);
    assert.ok(result.text.split(/\s+/u).length <= 30);
    assert.doesNotMatch(result.text, /case (details|information)|my medical history details|diagnosed with|केस|मेरी हिस्ट्री/i);
    for (const candidate of patient.differentials) {
      assert.ok(!result.text.toLowerCase().includes(candidate.split(/\s*[/(]/u)[0].toLowerCase()));
    }
    messages.push({ sender: "patient", text: result.text });
    return result.text;
  };
}

for (const patient of PATIENTS) {
  it(`keeps ${patient.name}'s presenting concern, timeline and role across language changes`, async () => {
    const ask = interview(patient.id);
    const [opening, onset] = anchors[patient.id];
    assert.match(await ask("Hello, what brings you in?"), opening);
    assert.match(await ask("कब से ऐसा हो रहा है?"), onset);
    assert.doesNotMatch(await ask("Kab se aisa ho raha hai?"), /[\u0900-\u097f]|not sure|nahi pata/iu);
    assert.match(await ask("What medicine do you take?"), new RegExp(patient.medications.split(" ")[0]));
    assert.match(await ask("परिवार में किसी और को भी है?"), /पता नहीं/);
    assert.match(await ask("Do you know your diagnosis?"), /don't know/);
    assert.match(await ask("I'm here to help."), /thank you/i);
    assert.match(await ask("Who won the football match?"), /not sure/i);
  });
}

it("distinguishes symptom clocks and retains the subject of short follow-ups", async () => {
  const ask = interview("aditya");
  assert.match(await ask("How is your breathing?"), /breath/i);
  assert.match(await ask("For how long?"), /six months/i);
  assert.match(await ask("Do you have a cough?"), /white phlegm/i);
  assert.match(await ask("Kab se?"), /das saal/i);
  assert.match(await ask("Do you smoke?"), /forty years/);
});

it("distinguishes triggers, relief, episode length and undocumented food effects", async () => {
  const gallbladder = interview("kavya");
  assert.match(await gallbladder("Khana khane ke baad dard badhta hai?"), /ghee/);
  assert.match(await gallbladder("How long does each episode last?"), /two or three hours/);
  assert.match(await interview("sneha")("Does eating make it worse?"), /helps a little/);
  assert.match(await interview("rahul")("Does eating make it worse?"), /not sure/);
});

it("retains negative symptoms and differentiates severity and location", async () => {
  assert.match(await interview("jane")("Dard kab se hai?"), /dard nahi/);
  assert.match(await interview("priya")("बुखार है?"), /नहीं/);
  assert.match(await interview("vikram")("How bad is the pain?"), /can't lie still/);
  assert.match(await interview("aarav")("Where does it hurt?"), /left arm/);
});

it("does not turn weakness into pain or transfer a symptom to a different body part", async () => {
  assert.match(await interview("ishita")("Where does it hurt?"), /not sure/);
  assert.match(await interview("meera")("Does your chest hurt?"), /not sure/);
  assert.match(await interview("ishita")("Any weakness in your arm?"), /left arm and leg/);
});

it("answers targeted questions about secondary symptoms and remembers repeated timing follow-ups", async () => {
  const ask = interview("aditya");
  await ask("How is your cough?");
  assert.match(await ask("For how long?"), /ten years/);
  assert.match(await ask("Kab se?"), /das saal/i);
  assert.match(await interview("diya")("How much water do you drink?"), /five litres/);
  assert.match(await interview("rohan")("खुजली कहाँ होती है?"), /पूरे बदन/);
});

it("handles the five turns reported from Aarav's production consultation in order", async () => {
  const ask = interview("aarav");
  assert.match(await ask("Hello Mr. Aarav, I'm your doctor today. What brings you in?"), /chest/);
  assert.match(await ask("Ky hua hai aapko"), /seene/);
  assert.match(await ask("Heart mai v pain ho rha tha ky aapke"), /seena|seene/);
  assert.match(await ask("Okay mai aapki treatment start krta hu abhi"), /ji.*theek/i);
  assert.match(await ask("Okay"), /ji.*theek/i);
});

it("answers two distinct interview questions and separates recurrence from medical history", async () => {
  const ask = interview("arjun");
  assert.match(await ask("Do you have a cough and do you smoke?"), /blood.*pack/i);
  assert.match(await ask("Pehle v hua tha kya?"), /yaad nahi/i);
  assert.match(await ask("Aap tension mt lo."), /shukriya/i);
  assert.match(await ask("Okay, let me examine you."), /okay, doctor/i);
});
