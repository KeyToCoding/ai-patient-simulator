// Patient-facing paraphrases of src/db/patients.ts, in English, Hindi and Roman Hindi.
// An absent detail means the simulator has no reliable answer to that question.
export type Line = readonly [string, string, string];
export type Profile = { opening: Line } & Partial<Record<
  "onset" | "episode" | "pain" | "severity" | "location" | "trigger" |
  "food" | "fever" | "smoking" | "emotion" | "history" | "more" |
  "weakness" | "thirst" | "dizziness" | "heart" | "itch" | "stool" | "swelling" | "weight" | "cough" | "breath" | "vomiting" | "urine" | "sweat" | "stiffness", Line>>;

const noFever: Line = ["I haven't had a fever.", "मुझे बुखार नहीं आया।", "Mujhe bukhar nahi aaya."];
const profiles: Record<string, Profile> = {
  jane: {
    opening: ["I saw blood in my pee this morning.", "आज सुबह मेरे पेशाब में खून दिखा।", "Aaj subah mere peshab mein khoon dikha."],
    onset: ["I first saw it this morning.", "आज सुबह पहली बार देखा।", "Aaj subah pehli baar dekha."],
    pain: ["No, it didn't hurt at all.", "नहीं, बिल्कुल दर्द नहीं हुआ।", "Nahi, bilkul dard nahi hua."],
    urine: ["It was bright red.", "पेशाब एकदम लाल था।", "Peshab ekdum laal tha."],
    history: ["I take a tablet for my blood pressure.", "मैं ब्लड प्रेशर की गोली लेती हूँ।", "Main blood pressure ki goli leti hoon."],
    emotion: ["Seeing blood like that scared me.", "खून देखकर डर लग गया।", "Khoon dekhkar darr lag gaya."],
    weight: ["My weight hasn't changed.", "मेरा वजन वही है।", "Mera wazan wahi hai."],
    fever: noFever,
  },
  aarav: {
    opening: ["My chest suddenly started hurting. It feels really tight.", "अचानक सीने में बहुत दर्द होने लगा। जैसे कोई दबा रहा हो।", "Achanak seene mein bahut dard hone laga. Jaise koi daba raha ho."],
    onset: ["It started about an hour ago.", "करीब एक घंटा पहले शुरू हुआ।", "Kareeb ek ghanta pehle shuru hua."],
    location: ["Right in the middle of my chest. It goes down my left arm.", "सीने के बीच में है। बाएँ हाथ तक जाता है।", "Seene ke beech mein hai. Baaye haath tak jaata hai."],
    severity: ["It feels like someone is squeezing my chest hard.", "लगता है जैसे कोई सीना ज़ोर से दबा रहा है।", "Lagta hai jaise koi seena zor se daba raha hai."],
    breath: ["I'm a little short of breath.", "थोड़ी साँस भी फूल रही है।", "Thodi saans bhi phool rahi hai."],
    sweat: ["Yes, I'm sweating.", "हाँ, पसीना आ रहा है।", "Haan, paseena aa raha hai."],
    history: ["I have high blood pressure. My tablets keep it under control.", "मेरा ब्लड प्रेशर दवा से काबू में रहता है।", "Mera blood pressure dawa se kaabu mein rehta hai."],
    emotion: ["I'm really scared, doctor.", "डॉक्टर साहब, बहुत डर लग रहा है।", "Doctor sahab, bahut darr lag raha hai."],
  },
  arjun: {
    opening: ["I've had a cough that won't go away.", "मेरी खाँसी जा ही नहीं रही।", "Meri khaansi ja hi nahi rahi."],
    onset: ["I've been coughing for three weeks.", "तीन हफ्ते से खाँसी है।", "Teen hafte se khaansi hai."],
    cough: ["Lately I've seen little streaks of blood in what I cough up.", "अब बलगम में थोड़ा खून भी दिखता है।", "Ab balgam mein thoda khoon bhi dikhta hai."],
    fever: ["I feel a little feverish in the evenings.", "शाम को हल्का बुखार आता है।", "Shaam ko halka bukhar aata hai."],
    sweat: ["I sweat at night.", "रात को पसीना आता है।", "Raat ko paseena aata hai."],
    smoking: ["I've smoked a pack a day for a long time.", "काफी समय से रोज़ एक पैकेट सिगरेट पीता हूँ।", "Kaafi samay se roz ek packet cigarette peeta hoon."],
    weight: ["I've lost five kilos without trying.", "बिना कोशिश किए पाँच किलो वजन घट गया।", "Bina koshish kiye paanch kilo wazan ghat gaya."],
  },
  rohan: {
    itch: ["I feel itchy all over.", "पूरे बदन में खुजली होती है।", "Poore badan mein khujli hoti hai."],
    stool: ["My stools look much paler than usual.", "पाखाने का रंग बहुत हल्का है।", "Paakhane ka rang bahut halka hai."],
    opening: ["My eyes have turned yellow and my pee is much darker.", "मेरी आँखें पीली हो गई हैं और पेशाब गहरा आ रहा है।", "Meri aankhein peeli ho gayi hain aur peshab gehra aa raha hai."],
    onset: ["I've noticed it over the past two weeks.", "करीब दो हफ्ते से ऐसा है।", "Kareeb do hafte se aisa hai."],
    pain: ["I haven't had any sudden stomach pain.", "पेट में अचानक तेज़ दर्द नहीं हुआ।", "Pet mein achanak tez dard nahi hua."],
    fever: noFever,
    food: ["I hardly feel like eating.", "खाने का मन ही नहीं करता।", "Khaane ka mann hi nahi karta."],
    weight: ["I've lost four kilos.", "चार किलो वजन कम हुआ है।", "Chaar kilo wazan kam hua hai."],
    more: ["I itch all over, and my stools look very pale.", "पूरे बदन में खुजली है और पाखाना बहुत हल्के रंग का है।", "Poore badan mein khujli hai aur paakhana bahut halke rang ka hai."],
  },
  sai: {
    opening: ["It takes a while for my pee to start, and the stream is weak.", "पेशाब शुरू होने में देर लगती है और धार कमज़ोर है।", "Peshab shuru hone mein der lagti hai aur dhaar kamzor hai."],
    onset: ["It's gradually got worse over six months.", "छह महीने से धीरे-धीरे बढ़ रहा है।", "Chhe mahine se dheere dheere badh raha hai."],
    urine: ["I get up four or five times a night to pee. I still feel like I need to go.", "रात में चार-पाँच बार उठता हूँ। फिर भी लगता है पेशाब बाकी है।", "Raat mein chaar paanch baar uthta hoon. Phir bhi lagta hai peshab baaki hai."],
    pain: ["It doesn't hurt when I pee.", "पेशाब करते समय दर्द नहीं होता।", "Peshab karte samay dard nahi hota."],
    fever: noFever,
  },
  vikram: {
    opening: ["I've got a terrible pain on the right side of my back.", "कमर के दाईं तरफ बहुत तेज़ दर्द है।", "Kamar ke daayi taraf bahut tez dard hai."],
    onset: ["It came on suddenly. I couldn't say exactly when.", "अचानक शुरू हुआ। ठीक समय याद नहीं।", "Achanak shuru hua. Theek samay yaad nahi."],
    location: ["From my right side it runs down into my groin and testicle.", "कमर के दाईं तरफ से नीचे अंडकोष तक जाता है।", "Kamar ke daayi taraf se neeche andkosh tak jaata hai."],
    severity: ["It comes in waves. I can't lie still.", "दर्द लहरों की तरह उठता है। लेटा भी नहीं जाता।", "Dard lehron ki tarah uthta hai. Leta bhi nahi jaata."],
    vomiting: ["I've thrown up twice.", "दो बार उल्टी हुई है।", "Do baar ulti hui hai."],
    fever: noFever,
  },
  ananya: {
    dizziness: ["I feel dizzy when I stand up.", "खड़े होने पर चक्कर आता है।", "Khade hone par chakkar aata hai."],
    heart: ["Sometimes my heart beats really fast.", "कभी-कभी दिल बहुत तेज़ धड़कता है।", "Kabhi kabhi dil bahut tez dhadakta hai."],
    opening: ["I get tired so easily. Even the stairs leave me out of breath.", "बहुत जल्दी थक जाती हूँ। सीढ़ियाँ चढ़ते ही साँस फूल जाती है।", "Bahut jaldi thak jaati hoon. Seedhiyaan chadhte hi saans phool jaati hai."],
    onset: ["I've been getting more tired over the last three months.", "तीन महीने से थकान बढ़ रही है।", "Teen mahine se thakaan badh rahi hai."],
    trigger: ["Even one flight of stairs leaves me out of breath.", "एक मंज़िल चढ़ने में ही साँस फूल जाती है।", "Ek manzil chadhne mein hi saans phool jaati hai."],
    more: ["My heart races sometimes, and I feel dizzy standing up.", "दिल तेज़ धड़कता है और खड़े होने पर चक्कर आता है।", "Dil tez dhadakta hai aur khade hone par chakkar aata hai."],
    food: ["I only eat vegetarian food.", "मैं शाकाहारी हूँ।", "Main shakahari hoon."],
  },
  diya: {
    thirst: ["I drink over five litres of water a day.", "रोज़ पाँच लीटर से ज़्यादा पानी पीती हूँ।", "Roz paanch litre se zyada paani peeti hoon."],
    food: ["My appetite is still good.", "भूख ठीक लगती है।", "Bhookh theek lagti hai."],
    opening: ["My mouth feels dry and I'm thirsty all the time.", "मुँह सूखा रहता है और बार-बार प्यास लगती है।", "Munh sookha rehta hai aur baar baar pyaas lagti hai."],
    onset: ["I've been this thirsty for six weeks.", "छह हफ्ते से इतनी प्यास लग रही है।", "Chhe hafte se itni pyaas lag rahi hai."],
    urine: ["I keep getting up to pee at night.", "रात में बार-बार पेशाब के लिए उठती हूँ।", "Raat mein baar baar peshab ke liye uthti hoon."],
    weight: ["I've lost five kilos in a month, even though I eat well.", "भूख ठीक है, फिर भी एक महीने में पाँच किलो घट गया।", "Bhookh theek hai, phir bhi ek mahine mein paanch kilo ghat gaya."],
    more: ["I drink over five litres of water a day.", "रोज़ पाँच लीटर से ज़्यादा पानी पीती हूँ।", "Roz paanch litre se zyada paani peeti hoon."],
  },
  priya: {
    severity: ["It burns a lot when I pee.", "पेशाब करते समय बहुत तेज़ जलन होती है।", "Peshab karte samay bahut tez jalan hoti hai."],
    opening: ["It really burns when I pee.", "पेशाब करते समय बहुत जलन होती है।", "Peshab karte samay bahut jalan hoti hai."],
    onset: ["The burning started two days ago.", "दो दिन से जलन है।", "Do din se jalan hai."],
    location: ["There's a dull ache low down in my belly.", "पेट के निचले हिस्से में हल्का-हल्का दर्द रहता है।", "Pet ke nichle hisse mein halka halka dard rehta hai."],
    urine: ["I have to rush to the toilet a lot.", "बार-बार पेशाब लगता है और रोकना मुश्किल होता है।", "Baar baar peshab lagta hai aur rokna mushkil hota hai."],
    fever: noFever,
  },
  ishita: {
    weakness: ["It's my left arm and leg. They suddenly felt weak.", "बाएँ हाथ और पैर में अचानक कमज़ोरी आ गई।", "Baaye haath aur pair mein achanak kamzori aa gayi."],
    opening: ["My left arm and leg suddenly felt weak. I fell.", "अचानक बाएँ हाथ-पैर में ताकत नहीं रही। मैं गिर गई।", "Achanak baaye haath pair mein taakat nahi rahi. Main gir gayi."],
    onset: ["About two hours ago, all of a sudden.", "करीब दो घंटे पहले, एकदम अचानक।", "Kareeb do ghante pehle, ekdum achanak."],
    location: ["It's my left arm and my left leg.", "बाएँ हाथ और बाएँ पैर में।", "Baaye haath aur baaye pair mein."],
    history: ["My blood pressure often stays high.", "मेरा ब्लड प्रेशर अक्सर ज़्यादा रहता है।", "Mera blood pressure aksar zyada rehta hai."],
    more: ["My family says my words sound unclear and my mouth looks crooked on the left.", "घरवाले कहते हैं बोली साफ़ नहीं है और मुँह बाईं तरफ टेढ़ा दिखता है।", "Gharwale kehte hain boli saaf nahi hai aur munh baayi taraf tedha dikhta hai."],
  },
  meera: {
    swelling: ["My knees are a little swollen.", "घुटने थोड़े सूजे हैं।", "Ghutne thode sooje hain."],
    opening: ["Both my knees hurt. Walking has been getting harder.", "दोनों घुटनों में दर्द है। चलने में दिक्कत बढ़ रही है।", "Dono ghutnon mein dard hai. Chalne mein dikkat badh rahi hai."],
    onset: ["My knees have hurt for five years. It's slowly getting worse.", "पाँच साल से घुटनों में दर्द है। धीरे-धीरे बढ़ रहा है।", "Paanch saal se ghutnon mein dard hai. Dheere dheere badh raha hai."],
    location: ["In both knees.", "दोनों घुटनों में।", "Dono ghutnon mein."],
    trigger: ["Walking or standing a long time makes it worse. Rest helps.", "चलने या देर तक खड़े रहने से बढ़ता है। आराम से कम होता है।", "Chalne ya der tak khade rehne se badhta hai. Aaraam se kam hota hai."],
    stiffness: ["My knees feel stiff for ten to fifteen minutes in the morning.", "सुबह दस-पंद्रह मिनट घुटने अकड़े रहते हैं।", "Subah das pandrah minute ghutne akde rehte hain."],
  },
  aditya: {
    opening: ["I get short of breath when I move around, and now my chest whistles.", "चलने-फिरने पर साँस फूलती है। अब सीने से सीटी जैसी आवाज़ आती है।", "Chalne phirne par saans phoolti hai. Ab seene se seeti jaisi awaaz aati hai."],
    onset: ["My breathing has got worse over the last six months.", "छह महीने से साँस की तकलीफ बढ़ रही है।", "Chhe mahine se saans ki taklif badh rahi hai."],
    cough: ["I've coughed up white phlegm for over ten years.", "दस साल से ज़्यादा हो गए, खाँसी में सफेद बलगम आता है।", "Das saal se zyada ho gaye, khaansi mein safed balgam aata hai."],
    smoking: ["I smoked a pack of bidis a day for forty years.", "चालीस साल तक रोज़ एक बंडल बीड़ी पीता था।", "Chalees saal tak roz ek bundle beedi peeta tha."],
    trigger: ["Moving around leaves me out of breath.", "चलने-फिरने से साँस फूलती है।", "Chalne phirne se saans phoolti hai."],
  },
  kavya: {
    opening: ["I keep getting a sharp pain high up on the right side of my belly.", "पेट में ऊपर दाईं तरफ बार-बार तेज़ दर्द उठता है।", "Pet mein upar daayi taraf baar baar tez dard uthta hai."],
    onset: ["I don't remember when it first happened. It usually starts an hour after a greasy meal.", "पहली बार कब हुआ, याद नहीं। अक्सर तला-भुना खाने के करीब एक घंटे बाद शुरू होता है।", "Pehli baar kab hua, yaad nahi. Aksar tala bhuna khaane ke kareeb ek ghante baad shuru hota hai."],
    episode: ["It lasts two or three hours at a time.", "एक बार में दो-तीन घंटे रहता है।", "Ek baar mein do teen ghante rehta hai."],
    location: ["High on the right side of my belly. It goes round to my right shoulder blade.", "पेट में ऊपर दाईं तरफ से पीछे दाएँ कंधे तक जाता है।", "Pet mein upar daayi taraf se peechhe daaye kandhe tak jaata hai."],
    food: ["Yes, especially after fried food or something with ghee.", "हाँ, खासकर तला हुआ या घी वाला खाना खाने के बाद।", "Haan, khaaskar tala hua ya ghee wala khaana khaane ke baad."],
    more: ["My belly feels bloated and I feel like throwing up.", "पेट फूलता है और उल्टी जैसा लगता है।", "Pet phoolta hai aur ulti jaisa lagta hai."],
  },
  rahul: {
    swelling: ["My right big toe is red, hot and swollen.", "दाएँ पैर का अंगूठा लाल, गरम और सूजा हुआ है।", "Daaye pair ka angootha laal, garam aur sooja hua hai."],
    opening: ["My right big toe hurts so much it woke me up.", "दाएँ पैर के अंगूठे में इतना दर्द हुआ कि नींद खुल गई।", "Daaye pair ke angoothe mein itna dard hua ki neend khul gayi."],
    onset: ["It woke me in the middle of the night.", "आधी रात को दर्द से नींद खुली।", "Aadhi raat ko dard se neend khuli."],
    location: ["In my right big toe. It's red and swollen.", "दाएँ पैर के अंगूठे में। लाल है और सूज गया है।", "Daaye pair ke angoothe mein. Laal hai aur sooj gaya hai."],
    severity: ["Even the bedsheet touching it hurts.", "चादर छूने से भी दर्द होता है।", "Chaadar chhoone se bhi dard hota hai."],
    food: ["I had red meat and alcohol yesterday.", "कल मैंने लाल मांस खाया था और शराब पी थी।", "Kal maine laal maans khaaya tha aur sharaab pi thi."],
  },
  sneha: {
    opening: ["I get a burning feeling high up in my belly.", "पेट के ऊपरी हिस्से में जलन होती है।", "Pet ke oopar wale hisse mein jalan hoti hai."],
    onset: ["It's been happening for four weeks.", "चार हफ्ते से ऐसा हो रहा है।", "Chaar hafte se aisa ho raha hai."],
    location: ["High up in my belly.", "पेट के ऊपरी हिस्से में।", "Pet ke oopar wale hisse mein."],
    food: ["Eating helps a little. The burning comes back two or three hours after meals.", "खाने से थोड़ा आराम मिलता है। दो-तीन घंटे बाद फिर जलन होती है।", "Khaane se thoda aaraam milta hai. Do teen ghante baad phir jalan hoti hai."],
    more: ["I burp a lot and get a sour taste in my mouth.", "बहुत डकार आती है और मुँह खट्टा हो जाता है।", "Bahut dakaar aati hai aur munh khatta ho jaata hai."],
  },
};

export function speechFor(id: string): Profile | undefined {
  return profiles[id];
}
