export type ConsultationLanguage = "english" | "hindi-devanagari" | "hinglish";

const hinglishKeywords = new Set([
  "kab", "kitni", "kitna", "kahan", "kidhar", "khana", "khaana", "baad", "se", "aur", "kuch", "pehle", "chinta", "darr", "ulti", "umar", "dobara", "khaansi", "jalan", "aap", "aapka", "aapki", "acha", "achha", "apka", "apni", "apne", "bataiye",
  "bataye", "batayein", "bukhar", "dard", "dawa", "dawai", "dikkat", "hai",
  "hain", "haan", "hoon", "ka", "kaise", "ke", "kese", "ki", "ko", "kya",
  "mein", "mera", "meri", "mere", "nahi", "nahin", "naam", "namaste", "pareshani",
  "peshab", "raha", "rahe", "rahi", "saans", "shikayat", "taklif", "thoda",
]);

export function detectLanguage(text: string): ConsultationLanguage {
  if (/[\u0900-\u097f]/u.test(text)) {
    return "hindi-devanagari";
  }

  const words = text.toLowerCase().split(/[^a-z]+/u).filter(Boolean);
  return words.some((word) => hinglishKeywords.has(word)) ? "hinglish" : "english";
}
