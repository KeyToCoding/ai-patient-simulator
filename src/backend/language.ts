export type ConsultationLanguage = "english" | "hindi-devanagari" | "hinglish";

const hinglishKeywords = new Set([
  "aapko", "aapke", "bhi", "abhi", "mai", "hu", "ji", "mat", "theek", "aisa", "kaisa", "kab", "kitni", "kitna", "kahan", "kidhar", "khana", "khaana", "baad", "se", "aur", "kuch", "pehle", "chinta", "darr", "ulti", "umar", "dobara", "khaansi", "jalan", "aap", "aapka", "aapki", "acha", "achha", "apka", "apni", "apne", "bataiye",
  "bataye", "batayein", "bukhar", "dard", "dawa", "dawai", "dikkat", "hai",
  "hain", "haan", "hoon", "ka", "kaise", "ke", "kese", "ki", "ko", "kya",
  "mein", "mera", "meri", "mere", "nahi", "nahin", "naam", "namaste", "pareshani",
  "peshab", "raha", "rahe", "rahi", "saans", "shikayat", "taklif", "thoda",
]);

export function detectLanguage(text: string): ConsultationLanguage {
  if (/[\u0900-\u097f]/u.test(text)) {
    return "hindi-devanagari";
  }

  const words = normalizeTurn(text).split(/[^a-z]+/u).filter(Boolean);
  return words.some((word) => hinglishKeywords.has(word)) ? "hinglish" : "english";
}

const romanVariants: Record<string, string> = {
  ky: "kya", kyaaa: "kya", kb: "kab", apko: "aapko", apke: "aapke",
  apki: "aapki", rha: "raha", rhi: "rahi", rhe: "rahe", h: "hai",
  v: "bhi", mt: "mat", lg: "lag", krta: "karta", krti: "karti",
  thik: "theek", accha: "achha", acha: "achha", kaisa: "kaisa",
};

export function normalizeTurn(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/[a-z]+/g, word => romanVariants[word] ?? word);
}

export function turnLanguage(turns: ReadonlyArray<{ sender: string; text: string }>): ConsultationLanguage {
  const doctor = turns.filter(turn => turn.sender === "doctor");
  const last = doctor.at(-1)?.text ?? "";
  if (/^\s*(?:ok(?:ay)?|h+m+|thanks?|thank you)[.!?\s]*$/i.test(last)) {
    const prior = doctor.slice(0, -1).reverse().find(turn => !/^\s*(?:ok(?:ay)?|h+m+|thanks?|thank you)[.!?\s]*$/i.test(turn.text));
    if (prior) return detectLanguage(prior.text);
  }
  return detectLanguage(last);
}
