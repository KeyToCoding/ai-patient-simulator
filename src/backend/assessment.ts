export type AssessmentCriterionId =
  | "onset"
  | "pain"
  | "history"
  | "lifestyle"
  | "fever"
  | "weightDiet";

export interface AssessmentCriterion {
  id: AssessmentCriterionId;
  label: string;
  observed: boolean;
  matchedTerms: string[];
}

export interface EducationalAssessment {
  rubric: "keyword-observation-v1";
  criteria: AssessmentCriterion[];
  observedCriteria: number;
  totalCriteria: number;
  empathyMessagesObserved: number;
  empathyTerms: string[];
  strengths: string[];
  areasToPractice: string[];
}

interface CriterionDefinition {
  id: AssessmentCriterionId;
  label: string;
  terms: string[];
}

const CRITERIA: CriterionDefinition[] = [
  {
    id: "onset",
    label: "Symptom onset and duration",
    terms: [
      "when",
      "since",
      "how long",
      "how many days",
      "start",
      "started",
      "morning",
      "first",
      "kab",
      "kab se",
      "kab hua",
      "kab shuru",
      "kitne din",
      "kitne samay",
      "shuru",
      "shuruaat",
      "कब",
      "कब से",
      "कब हुआ",
      "कब शुरू",
      "कितने दिन",
      "कितने समय",
      "शुरू",
      "शुरुआत",
    ],
  },
  {
    id: "pain",
    label: "Pain or discomfort",
    terms: [
      "pain",
      "hurt",
      "ache",
      "discomfort",
      "dard",
      "taklif",
      "takleef",
      "dikkat",
      "jalan",
      "दर्द",
      "तकलीफ़",
      "तकलीफ",
      "दिक्कत",
      "जलन",
    ],
  },
  {
    id: "history",
    label: "Medical history and medication",
    terms: [
      "history",
      "medication",
      "medicine",
      "past",
      "dawai",
      "dawa",
      "dava",
      "purani bimari",
      "pehle ki bimari",
      "itihas",
      "इलाज",
      "पुरानी बीमारी",
      "पहले की बीमारी",
      "दवा",
      "इतिहास",
    ],
  },
  {
    id: "lifestyle",
    label: "Lifestyle or tobacco exposure",
    terms: [
      "smoke",
      "smoking",
      "tobacco",
      "cigarette",
      "alcohol",
      "tambaku",
      "dhumrapan",
      "sharab",
      "daru",
      "bidi",
      "beedi",
      "तंबाकू",
      "धूम्रपान",
      "सिगरेट",
      "बीड़ी",
      "शराब",
      "दारू",
    ],
  },
  {
    id: "fever",
    label: "Fever or temperature",
    terms: [
      "fever",
      "temp",
      "temperature",
      "chills",
      "bukhar",
      "bukhaar",
      "tapmaan",
      "बुखार",
      "तापमान",
      "कंपकंपी",
    ],
  },
  {
    id: "weightDiet",
    label: "Weight or diet",
    terms: [
      "weight",
      "loss",
      "diet",
      "food",
      "eat",
      "appetite",
      "wajan",
      "wazan",
      "khana",
      "bhook",
      "bhookh",
      "khane ka mann",
      "वजन",
      "वज़न",
      "खाना",
      "भोजन",
      "भूख",
      "खाने का मन",
    ],
  },
];

const EMPATHY_TERMS = [
  "sorry",
  "understand",
  "anxious",
  "nervous",
  "worry",
  "fear",
  "comfortable",
  "help",
  "care",
  "okay",
  "concern",
  "samajh",
  "samajh sakta",
  "samajh sakti",
  "chinta",
  "chinta mat",
  "ghabra",
  "darr",
  "pareshan",
  "fikar",
  "aap aaram se",
  "koi baat nahi",
  "main madad",
  "madad",
  "tension",
  "tension mat",
  "समझ",
  "चिंता",
  "चिंता मत",
  "परेशान",
  "घबराइए मत",
  "डर",
  "मदद",
  "आप आराम से",
  "कोई बात नहीं",
];

function containsTerm(text: string, term: string): boolean {
  const normalizedTerm = term.normalize("NFC").toLowerCase();
  if (/^[\u0900-\u097f\s]+$/u.test(normalizedTerm)) {
    return text.includes(normalizedTerm);
  }
  const escaped = normalizedTerm.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&").replace(/\s+/gu, "\\s+");
  return new RegExp(`(?:^|[^a-z])${escaped}(?:$|[^a-z])`, "iu").test(text);
}

function matchedTerms(texts: string[], terms: string[]): string[] {
  return terms.filter((term) => texts.some((text) => containsTerm(text, term)));
}

export function assessConsultation(
  messages: Array<{ sender: "doctor" | "patient"; text: string }>,
): EducationalAssessment {
  const doctorMessages = messages
    .filter((message) => message.sender === "doctor")
    .map((message) => message.text.normalize("NFC").toLowerCase());

  const criteria: AssessmentCriterion[] = CRITERIA.map((criterion) => {
    const terms = matchedTerms(doctorMessages, criterion.terms);
    return {
      id: criterion.id,
      label: criterion.label,
      observed: terms.length > 0,
      matchedTerms: terms,
    };
  });
  const empathyTerms = matchedTerms(doctorMessages, EMPATHY_TERMS);
  const empathyMessagesObserved = doctorMessages.filter((message) =>
    EMPATHY_TERMS.some((term) => containsTerm(message, term)),
  ).length;

  return {
    rubric: "keyword-observation-v1",
    criteria,
    observedCriteria: criteria.filter((criterion) => criterion.observed).length,
    totalCriteria: criteria.length,
    empathyMessagesObserved,
    empathyTerms,
    strengths: criteria
      .filter((criterion) => criterion.observed)
      .map((criterion) => `${criterion.label} mentioned (matched: ${criterion.matchedTerms.join(", ")}).`),
    areasToPractice: criteria
      .filter((criterion) => !criterion.observed)
      .map((criterion) => `Consider asking about ${criterion.label.toLowerCase()}.`),
  };
}
