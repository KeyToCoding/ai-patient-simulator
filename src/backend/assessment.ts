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
    terms: ["when", "since", "how long", "start", "started", "morning", "first", "kab", "kab se", "shuru", "कब", "कब से", "शुरू"],
  },
  {
    id: "pain",
    label: "Pain or discomfort",
    terms: ["pain", "hurt", "ache", "dard", "taklif", "दर्द", "तकलीफ़", "तकलीफ"],
  },
  {
    id: "history",
    label: "Medical history and medication",
    terms: ["history", "medication", "medicine", "past", "dawai", "dawa", "itihas", "दवा", "इतिहास"],
  },
  {
    id: "lifestyle",
    label: "Lifestyle or tobacco exposure",
    terms: ["smoke", "smoking", "tobacco", "cigarette", "alcohol", "tambaku", "dhumrapan", "तंबाकू", "धूम्रपान", "शराब"],
  },
  {
    id: "fever",
    label: "Fever or temperature",
    terms: ["fever", "temp", "temperature", "bukhar", "बुखार", "तापमान"],
  },
  {
    id: "weightDiet",
    label: "Weight or diet",
    terms: ["weight", "loss", "diet", "food", "eat", "wajan", "khana", "वजन", "खाना", "भोजन"],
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
  "chinta",
  "ghabra",
  "darr",
  "madad",
  "tension",
  "समझ",
  "चिंता",
  "डर",
  "मदद",
];

function containsTerm(text: string, term: string): boolean {
  if (/^[\u0900-\u097f]+$/u.test(term)) {
    return text.includes(term);
  }
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&").replace(/\s+/gu, "\\s+");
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
