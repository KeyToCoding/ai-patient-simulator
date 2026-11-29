// Canned bilingual responses for fictional patient cases.
import { detectLanguage } from "./language";

export function getMockResponse(
  doctorText: string,
  name: string,
  complaint: string,
  history: string
): string {
  const query = doctorText.toLowerCase();
  const firstName = name.split(" ")[0];

  const detectedLang = detectLanguage(doctorText);
  const isHindiScript = detectedLang === "hindi-devanagari";
  const isHinglish = detectedLang === "hinglish";

  // Tokenize the input string into lowercase alphanumeric and Devanagari words
  const words = query.split(/[^a-zA-Z0-9\u0900-\u097F]/).filter(Boolean);
  const caseSentences = [complaint, history]
    .flatMap((detail) => detail.split(/(?<=[.!?])\s+/u))
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const findCaseDetail = (pattern: RegExp) =>
    caseSentences.find((sentence) => pattern.test(sentence));

  // 1. GREETINGS
  const hasGreeting = words.some(w => 
    ["hello", "hi", "namaste", "pranam", "kese", "kaise", "morning", "afternoon", "नमस्ते", "प्रणाम", "कैसे", "कैसा"].includes(w)
  );
  if (hasGreeting) {
    if (isHindiScript) {
      return `नमस्ते डॉक्टर। शुक्रिया। मेरा नाम ${firstName} है।`;
    }
    if (isHinglish) {
      return `Namaste doctor. Thank you. Mera naam ${firstName} hai.`;
    }
    return `Hello doctor. Thank you. My name is ${firstName}.`;
  }

  // 2. PRESCRIBING MEDICINE / TREATMENT (Doctor offers medicine/prescription)
  const isPrescribing = 
    (words.some(w => ["medicine", "medicines", "prescription", "prescribe", "dawa", "dawai", "dava", "davai", "prescribing", "suji"].includes(w)) &&
     words.some(w => ["give", "giving", "write", "prescribe", "prescribed", "start", "starting", "de", "doonga", "dungi", "likh", "chalu", "shuru", "prescribing"].includes(w))) ||
    query.includes("prescribing") || 
    query.includes("will give") ||
    query.includes("dawa de") ||
    query.includes("dawa likh") ||
    query.includes("dawai de") ||
    query.includes("prescription de") ||
    query.includes("prescription likh");

  if (isPrescribing) {
    if (isHindiScript) {
      return `ठीक है डॉक्टर। यह दवाई किस लिए है?`;
    }
    if (isHinglish) {
      return `Theek hai doctor. Yeh dawai kis liye hai?`;
    }
    return `Okay doctor. What is this medicine for?`;
  }

  // 3. DIET / FOOD / DRINK (Doctor asks about food/eating)
  const asksFood = words.some(w => 
    ["eat", "eaten", "ate", "food", "dinner", "lunch", "breakfast", "drink", "drinking", "खाया", "खाना", "पिया", "खाते"].includes(w) ||
    w.includes("khay") || w.includes("khaay") || w.includes("khate") || w.includes("peey") || w.includes("piya")
  );
  if (asksFood) {
    if (isHindiScript) {
      return `मुझे इस बारे में पक्का याद नहीं है डॉक्टर। मेरी मुख्य परेशानी है: "${complaint}"।`;
    }
    if (isHinglish) {
      return `Mujhe is baare mein pakka yaad nahi hai doctor. Meri mukhya pareshani hai: "${complaint}".`;
    }
    return `I'm not sure about that, doctor. My main concern is: "${complaint}".`;
  }

  // 4. REASSURANCE / EMPATHY (Doctor reassures patient)
  const isReassurance = 
    query.includes("don't worry") || 
    query.includes("no need to worry") || 
    query.includes("not a big") || 
    query.includes("not serious") ||
    query.includes("everything will be") ||
    query.includes("all will be") ||
    query.includes("chinta") || 
    query.includes("daro mat") || 
    query.includes("ghabrao mat") ||
    query.includes("koi baat nahi") ||
    words.some(w => ["relax", "calm", "daro", "ghabrao", "darna", "ghabrana"].includes(w));
  if (isReassurance) {
    if (isHindiScript) {
      return `आपकी बात सुनकर अच्छा लगा डॉक्टर।`;
    }
    if (isHinglish) {
      return `Aapki baat sunkar achha laga doctor.`;
    }
    return `Thank you for listening, doctor.`;
  }

  // 5. HISTORY & MEDICATIONS
  const asksHistory = words.some(w => 
    ["medication", "medications", "medicine", "medicines", "history", "past", "dawa", "dawai", "dava", "davai", "itihas", "pehle", "दवा", "दवाई", "इतिहास", "पहले"].includes(w)
  );
  if (asksHistory) {
    if (isHindiScript) {
      return `डॉक्टर, मेरे केस की डिटेल्स और हिस्ट्री यह है: ${history}`;
    }
    if (isHinglish) {
      return `Doctor, mere case ki details aur history yeh hai: ${history}`;
    }
    return `Here are my medical history details, doctor: ${history}`;
  }

  // 6. CHIEF COMPLAINT (What happened?)
  const asksComplaint = 
    query.includes("bring you") || 
    query.includes("brings you") ||
    words.some(w => ["wrong", "happen", "happened", "symptom", "symptoms", "problem", "problems", "complaint", "taklif", "shikayat", "dikkat", "pareshani", "bimari", "तकलीफ", "शिकायत", "दिक्कत", "परेशानी", "बीमारी"].includes(w)) ||
    (words.some(w => ["kya", "ky"].includes(w)) && (words.includes("hua") || words.includes("hai") || words.includes("dikkat") || words.includes("pareshani"))) ||
    (words.includes("क्या") && (words.includes("हुआ") || words.includes("है") || words.includes("दिक्कत") || words.includes("परेशानी")));

  if (asksComplaint) {
    if (isHindiScript) {
      return `डॉक्टर, मुझे यह परेशानी है: "${complaint}"।`;
    }
    if (isHinglish) {
      return `Doctor, mujhe yeh pareshani hai: "${complaint}".`;
    }
    return `Doctor, I came in because of this: "${complaint}".`;
  }

  // 7. PAIN / DISCOMFORT
  const asksPain = words.some(w => 
    ["pain", "pains", "painless", "hurt", "hurts", "ache", "aches", "aching", "burn", "burning", "sting", "stinging", "dard", "jalan", "taklif", "दर्द", "जलन", "तकलीफ"].includes(w)
  );
  if (asksPain) {
    const detail = findCaseDetail(/pain|hurt|ache|dard|दर्द|जलन|painless/iu);
    if (isHindiScript) {
      return detail
        ? `डॉक्टर, मेरी केस जानकारी में यह लिखा है: "${detail}"।`
        : "डॉक्टर, इस बारे में मेरी केस जानकारी में कुछ नहीं लिखा है।";
    }
    if (isHinglish) {
      return detail
        ? `Doctor, meri case details mein yeh likha hai: "${detail}".`
        : "Doctor, meri case details mein is baare mein kuch nahi likha hai.";
    }
    return detail
      ? `Doctor, my case details say: "${detail}".`
      : "Doctor, this detail is not in my case information.";
  }

  // 8. FEVER / INFECTION
  const asksFever = words.some(w => 
    ["fever", "fevers", "temp", "temperature", "hot", "bukhar", "garam", "बुखार", "गर्म"].includes(w)
  );
  if (asksFever) {
    const detail = findCaseDetail(/fever|temperature|bukhar|बुखार|तापमान/iu);
    if (isHindiScript) {
      return detail
        ? `डॉक्टर, मेरी केस जानकारी में यह लिखा है: "${detail}"।`
        : "डॉक्टर, इस बारे में मेरी केस जानकारी में कुछ नहीं लिखा है।";
    }
    if (isHinglish) {
      return detail
        ? `Doctor, meri case details mein yeh likha hai: "${detail}".`
        : "Doctor, meri case details mein is baare mein kuch nahi likha hai.";
    }
    return detail
      ? `Doctor, my case details say: "${detail}".`
      : "Doctor, this detail is not in my case information.";
  }

  // 9. SMOKING / TOBACCO
  const asksSmoking = words.some(w => 
    ["smoke", "smoked", "smoking", "tobacco", "cigarette", "cigarettes", "bidi", "beedi", "tambaku", "धूम्रपान", "तम्बाकू", "सिगरेट", "बीड़ी"].includes(w)
  );
  if (asksSmoking) {
    const detail = findCaseDetail(/smok|cigarette|tobacco|bidi|धूम्रपान|सिगरेट|तंबाकू/iu);
    if (isHindiScript) {
      return detail
        ? `डॉक्टर, मेरी केस जानकारी में यह लिखा है: "${detail}"।`
        : "डॉक्टर, इस बारे में मेरी केस जानकारी में कुछ नहीं लिखा है।";
    }
    if (isHinglish) {
      return detail
        ? `Doctor, meri case details mein yeh likha hai: "${detail}".`
        : "Doctor, meri case details mein is baare mein kuch nahi likha hai.";
    }
    return detail
      ? `Doctor, my case details say: "${detail}".`
      : "Doctor, this detail is not in my case information.";
  }

  // GENERAL FALLBACK PRESERVING CHARACTER
  if (isHindiScript) {
    return `मुझे इस बारे में केस जानकारी से ज़्यादा पता नहीं है डॉक्टर।`;
  }
  if (isHinglish) {
    return `Mujhe is baare mein case details se zyada pata nahi hai doctor.`;
  }
  return `I'm not sure about that, doctor. It isn't in my case details.`;
}
