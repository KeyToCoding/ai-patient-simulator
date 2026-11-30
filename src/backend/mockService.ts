import type { Patient } from "../db/patients";
import type { ChatMessage } from "./chatService";
import { detectLanguage } from "./language";
import { speechFor, type Line, type Profile } from "./patientSpeech";

type Topic = keyof Profile | "family" | "diagnosis" | "medication" | "allergy" |
  "empathy" | "name" | "age" | "greet" | "unknown";
const unknown: Line = ["I'm not sure, doctor.", "पक्का नहीं पता, डॉक्टर।", "Pakka nahi pata, doctor."];
const unknownAgain: Line = ["I couldn't say for sure.", "ठीक से याद नहीं है।", "Theek se nahi pata."];
const rules: [Topic, RegExp][] = [
  ["diagnosis", /diagnos|what disease|what do you think you have|which disease|is it (?:cancer|a heart attack|diabetes|a stroke)|should (?:i|we|you) (?:take|give|prescribe)|इलाज|निदान|कौन सी बीमारी|क्या बीमारी|kaun si bimari|kya bimari|treatment|prescribe|recommend|what should .*take|क्या दवा दूँ/iu],
  ["family", /family|relative|parents|runs in|ghar mein|parivaar|parivar|परिवार|घर में/iu],
  ["allergy", /allerg|एलर्जी/iu],
  ["medication", /medicat|medicine|tablets?|pills?|dawa|dava|दवा|गोली/iu],
  ["stiffness", /stiff|akad|अकड़/iu],
  ["weight", /weight|wazan|vajan|वज़न|वजन/iu],
  ["smoking", /smok|cigarette|tobacco|beedi|bidi|सिगरेट|बीड़ी|तंबाकू/iu],
  ["fever", /fever|temperature|bukha?r|बुखार|तापमान/iu],
  ["cough", /cough|phlegm|sputum|khaa?nsi|balgam|खाँसी|खांसी|बलगम/iu],
  ["breath", /breath|wheez|saans|सांस|साँस/iu],
  ["vomiting", /vomit|throw.*up|ulti|उल्टी/iu],
  ["weakness", /weak(?:ness)? in|feel weak|kamzori|कमज़ोरी|कमजोरी/iu],
  ["thirst", /thirst|how much water|pyaas|paani|प्यास|पानी/iu],
  ["heart", /heart (?:rac|beat)|palpitation|dhadkan|धड़क/iu],
  ["dizziness", /dizz|chakkar|चक्कर/iu],
  ["itch", /itch|khujli|खुजली/iu],
  ["stool", /stools?|poop|पाखाना/iu],
  ["swelling", /swollen|swelling|sujan|सूजन/iu],
  ["sweat", /sweat|paseen|पसीन/iu],
  ["food", /\b(eat|eating|ate|food|diet|meals?|appetite|alcohol)\b|khaa?n[ae]|bhookh|खान|भूख|शराब/iu],
  ["pain", /pain|hurt|ache|burn|dard|jalan|दर्द|जलन/iu],
  ["urine", /pee\b|urin|peshab|पेशाब/iu],
  ["history", /medical history|other (?:health|medical)|past illness|blood pressure|pehle|पहले|इतिहास|ब्लड प्रेशर/iu],
  ["empathy", /i understand|sorry|here to help|don't worry|listening|ghabrao mat|chinta mat|चिंता मत|समझ सकत/iu],
  ["emotion", /feel about|feeling emotionally|worried|scared|anxious|emotion|darr|chinta|घबरा|डर|चिंता/iu],
  ["more", /other symptoms|any other|anything else|tell me more|what else|aur (?:kuch|bata)|और (?:कुछ|बत)/iu],
  ["name", /your name|naam|नाम/iu],
  ["age", /how old|your age|umar|उम्र/iu],
  ["opening", /brings? you|brought you|wrong|problem|complaint|symptoms?|how .*feel|what happened|troubling|bothering|takli[fph]|dikkat|pareshani|kya hua|क्या हुआ|तकली[फ़फ]|दिक्कत|परेशानी/iu],
  ["greet", /\b(hello|hi|namaste|morning)\b|नमस्ते/iu],
];

function topicOf(text: string): Topic {
  return rules.find(([, pattern]) => pattern.test(text))?.[0] ?? "unknown";
}

const onset = /how long|when (?:did|was|does|do|has|have|exactly)|^when[?!. ]*$|since when|duration|kab|kitne (?:din|samay)|कब|कितने (दिन|समय)|कितनी देर/iu;
const location = /where|which side|spread|radiat|kaha[nm]?|kidhar|कहाँ|कहां|किधर|किस तरफ/iu;
const severity = /how (bad|severe|strong|intense)|scale|out of (?:10|ten)|kitna (?:tez|dard)|kitni taklif|कितना (?:तेज़?|दर्द)/iu;
const triggers = /worse|better|relie[fv]|trigger|aggravat|badhta|badht|aaraam|बढ़|आराम/iu;
const repeat = /say that again|repeat that|dobara|फिर से|दोबारा/iu;

export function getMockResponse(messages: ChatMessage[], patient: Patient): string {
  const question = messages.at(-1)?.text.normalize("NFC").trim() ?? "";
  const language = detectLanguage(question);
  const index = language === "english" ? 0 : language === "hinglish" ? 2 : 1;
  const previous = messages.slice(0, -1);
  const lastReply = previous.findLast((m) => m.sender === "patient")?.text;
  const facts = speechFor(patient.id);
  if (!facts) return unknown[index];
  const topic = topicOf(question);
  // Resolve elliptical timing questions against the preceding exchange only.
  const precedingQuestion = previous.findLast((m) =>
    m.sender === "doctor" && !(topicOf(m.text) === "unknown" && /^(?:for how long|how long|since when|kab se|कब से)[?!. ]*$/iu.test(m.text.trim()))
  )?.text ?? "";
  const priorTopic = topicOf(precedingQuestion);
  const subject = topic === "unknown" ? priorTopic : topic;
  let answer: Line | undefined;
  // A question about a different body part must not confirm a new symptom.
  const sites: [RegExp, string[]][] = [
    [/chest|seene|सीने|छाती/iu, ["aarav"]],
    [/knee|ghutn|घुटन/iu, ["meera"]],
    [/toe|angoot|अंगूठ/iu, ["rahul"]],
    [/belly|stomach|abdom|\bpet\b|पेट/iu, ["rohan", "priya", "kavya", "sneha"]],
    [/back|flank|kamar|कमर/iu, ["vikram"]],
    [/head|earache|tooth|teeth|सिर|दाँत/iu, []],
  ];
  if (topic === "pain" && sites.some(([pattern, patients]) => pattern.test(question) && !patients.includes(patient.id))) return unknown[index];
  if (repeat.test(question) && lastReply) {
    // Translate only recognized patient lines, never echo client-supplied text.
    answer = Object.values(facts).find((line) => line.includes(lastReply));
  } else if (topic === "diagnosis") {
    answer = ["I don't know what's causing it, doctor.", "मुझे नहीं पता इसकी वजह क्या है, डॉक्टर।", "Mujhe nahi pata iski wajah kya hai, doctor."];
  } else if (topic === "family") {
    answer = ["I'm not sure about my family.", "परिवार में किसी को है या नहीं, मुझे पता नहीं।", "Parivaar mein kisi ko hai ya nahi, mujhe pata nahi."];
  } else if (topic === "allergy") {
    const allergy = patient.allergies.split(" (")[0];
    const names: Record<string, string> = { Penicillin: "पेनिसिलिन", Aspirin: "एस्पिरिन", "Sulfa drugs": "सल्फा की दवाइयाँ" };
    answer = allergy === "None known"
      ? ["None that I know of.", "जहाँ तक मुझे पता है, कोई नहीं।", "Jahaan tak mujhe pata hai, koi nahi."]
      : [allergy + ".", (names[allergy] ?? allergy) + "।", allergy + "."];
  } else if (topic === "medication") {
    const med = patient.medications.split(" daily")[0];
    const male = patient.gender === "Male";
    answer = [`I take ${med} every day.`, `रोज़ ${med} की गोली ${male ? "लेता" : "लेती"} हूँ।`, `Roz ${med} ki goli ${patient.gender === "Male" ? "leta" : "leti"} hoon.`];
  } else if (topic === "empathy") {
    answer = ["Thank you for listening.", "मेरी बात सुनने के लिए शुक्रिया।", "Meri baat sunne ke liye shukriya."];
  } else if (topic === "age") {
    answer = [`I'm ${patient.age}.`, `मेरी उम्र ${patient.age} साल है।`, `Meri umar ${patient.age} saal hai.`];
  } else if (topic === "name" || topic === "greet") {
    answer = topic === "name" ? [patient.name, patient.name, patient.name] : ["Hello, doctor.", "नमस्ते डॉक्टर।", "Namaste doctor."];
  } else if (topic === "food" && triggers.test(question)) {
    if (patient.id === "kavya" || patient.id === "sneha") answer = facts.food;
  } else if (onset.test(question)) {
    if (subject === "pain" && facts.pain) answer = facts.pain;
    else if (subject === "thirst" && patient.id === "diya") answer = facts.onset;
    else if (subject === "cough" && patient.id === "aditya") answer = facts.cough;
    else if (subject === "weight" && patient.id === "diya") answer = facts.weight;
    else if (subject === "stiffness") answer = facts.stiffness;
    else if (subject === "smoking") answer = facts.smoking;
    else if (facts.episode && /last|each|kitni der|कितनी देर/iu.test(question)) answer = facts.episode;
    else if (["unknown", "opening", "greet", "more"].includes(subject) || (subject === "pain" && (facts.location && patient.id !== "ishita")) || (subject === "urine" && ["jane","sai","rohan","priya"].includes(patient.id)) || (subject === "breath" && ["aditya","ananya"].includes(patient.id)) || (subject === "cough" && patient.id === "arjun")) answer = facts.onset;
    else if (subject === "fever" && facts.fever) answer = facts.fever;
  } else if (location.test(question)) {
    if (topic === "itch" || topic === "weakness" || topic === "swelling") answer = facts[topic];
    if (topic === "pain" || (topic === "unknown" && /where (?:exactly|is it|does it)|^where[?!. ]*$|कहाँ|कहां|kahan/iu.test(question))) answer = facts.pain ?? (patient.id === "ishita" && subject !== "weakness" ? undefined : facts.location);
  } else if (severity.test(question)) {
    if (["unknown", "opening", "pain"].includes(topic)) answer = facts.severity ?? facts.pain;
  } else if (triggers.test(question)) {
    answer = facts.trigger ?? (["kavya", "sneha"].includes(patient.id) ? facts.food : undefined);
  } else {
    if (topic === "more") {
      answer = [facts.more, facts.cough, facts.urine, facts.location, facts.sweat, facts.stiffness, facts.vomiting, facts.weight, facts.trigger]
        .find((line) => line && !previous.some((m) => m.sender === "patient" && line.includes(m.text)));
    } else {
      if (topic === "pain") answer = facts.pain ?? facts.severity ?? (patient.id === "ishita" ? undefined : facts.location);
      else if (topic === "breath") answer = facts.breath ?? (["aditya","ananya"].includes(patient.id) ? facts.trigger : undefined);
      else if (topic === "vomiting" && patient.id === "kavya") answer = facts.more;
      else if (topic === "emotion") answer = facts.emotion ?? ["I'd like to know what's going on.", "बस जानना है कि ऐसा क्यों हो रहा है।", "Bas jaanna hai ki aisa kyun ho raha hai."];
      else if (topic === "urine" && patient.id === "rohan") answer = facts.opening;
      else if (topic in facts) answer = facts[topic as keyof Profile];
    }
  }
  if (answer) return answer[index];
  if (lastReply === unknown[index]) return unknownAgain[index];
  return unknown[index];
}
