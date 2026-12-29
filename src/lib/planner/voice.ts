import type { Preferences } from "@/types";
import { money, plural } from "@/lib/format";

export type Language = Preferences["language"];

/* ---------------------------------------------------------------- Reading */

/** Hindi words the planner understands, mapped to the romanised words its rules already look for. Longer words first. */
const HINDI: [RegExp, string][] = [
  [/पुडुचेरी|पांडिचेरी|पॉन्डिचेरी/g, "pondicherry"],
  [/अंडमान/g, "andaman"],
  [/दार्जिलिंग/g, "darjeeling"],
  [/मेघालय|शिलांग|शिलॉन्ग/g, "meghalaya"],
  [/ऋषिकेश/g, "rishikesh"],
  [/उदयपुर/g, "udaipur"],
  [/गोकर्ण/g, "gokarna"],
  [/अलीबाग/g, "alibaug"],
  [/वर्कला/g, "varkala"],
  [/लद्दाख|लेह/g, "ladakh"],
  [/मनाली/g, "manali"],
  [/कसोल/g, "kasol"],
  [/हम्पी/g, "hampi"],
  [/कूर्ग/g, "coorg"],
  [/गोवा/g, "goa"],
  [/बेंगलुरु|बैंगलोर|बंगलौर/g, "bengaluru"],
  [/हैदराबाद/g, "hyderabad"],
  [/कोलकाता/g, "kolkata"],
  [/दिल्ली/g, "delhi"],
  [/मुंबई|मुम्बई/g, "mumbai"],
  [/चेन्नई/g, "chennai"],
  [/पुणे/g, "pune"],
  [/समुद्र|समंदर|समुंदर|बीच/g, "beach"],
  [/पहाड़ों|पहाड़ी|पहाड़/g, "pahad"],
  [/जंगल/g, "jungle"],
  [/रोमांटिक/g, "romantic"],
  [/पार्टी/g, "party"],
  [/रोड ट्रिप/g, "road trip"],
  [/खाना|खाने/g, "khana"],
  [/शांति|सुकून|आराम|थक/g, "sukoon"],
  [/दोस्तों|दोस्त|यार/g, "dost"],
  [/परिवार|फैमिली/g, "family"],
  [/अकेले|अकेला|अकेली/g, "akele"],
  [/पत्नी|पति|गर्लफ्रेंड|बॉयफ्रेंड/g, "partner"],
  [/डेट/g, "date"],
  [/दिनों|दिन/g, "din"],
  [/रातें|रात/g, "raat"],
  [/हफ़्ते|हफ्ते|हफ़्ता|हफ्ता/g, "hafta"],
  [/वीकेंड|वीकेन्ड/g, "weekend"],
  [/हज़ार|हजार/g, "k"],
  [/लाख/g, "lakh"],
  [/रुपये|रुपए|रुपया/g, "rupees"],
  [/एक/g, "ek"],
  [/दो/g, "do"],
  [/तीन/g, "teen"],
  [/चार/g, "chaar"],
  [/पांच|पाँच/g, "paanch"],
  [/सस्ता|सस्ती|कम पैसे/g, "sasta"],
  [/हटाओ|हटा दो|निकालो/g, "hatao"],
  [/जोड़ो|जोड़ दो/g, "add"],
  [/बदलो|बदल दो/g, "badal"],
  [/और/g, "aur"],
  [/ज़्यादा|ज्यादा/g, "zyada"],
  [/कहीं भी|सरप्राइज़|सरप्राइज/g, "surprise"],
  [/आज/g, "aaj"],
  [/आस ?पास/g, "aas paas"],
  [/जाना/g, "jaana"],
  [/लोग/g, "log"],
  [/से/g, "se"],
  [/में/g, "mein"],
  [/नमस्ते/g, "namaste"],
];
/** Rewrites Hindi script into the words the parser knows. Text without any Hindi comes back unchanged. */
export function romanise(raw: string): string {
  if (!/[\u0900-\u097f]/.test(raw)) return raw;
  let t = raw.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
  for (const [r, w] of HINDI) t = t.replace(r, ` ${w} `);
  return t.replace(/\s+/g, " ").trim();
}

const ROMAN_HINDI =
  /\b(mujhe|jaana|jana|hai|hain|chahiye|karo|kahan|kidhar|mere|yaar|sukoon|din|sasta|bhai|kuch|chalo|akela|akele|dost|hatao|badal|zyada|thoda|kya|batao)\b/i;
/** Reply in the language someone just used. If the message gives no clue, use the one they picked in settings. */
export const languageOf = (raw: string, preferred: Language = "English"): Language =>
  /[\u0900-\u097f]/.test(raw) ? "Hindi" : ROMAN_HINDI.test(raw) ? "Hinglish" : preferred;

/* ---------------------------------------------------------------- Speaking */

const PLACES_HI: Record<string, string> = {
  goa: "गोवा",
  manali: "मनाली",
  kasol: "कसोल",
  rishikesh: "ऋषिकेश",
  udaipur: "उदयपुर",
  varkala: "वर्कला",
  gokarna: "गोकर्ण",
  coorg: "कूर्ग",
  meghalaya: "मेघालय",
  ladakh: "लद्दाख",
  pondicherry: "पुडुचेरी",
  andaman: "अंडमान",
  hampi: "हम्पी",
  darjeeling: "दार्जिलिंग",
  alibaug: "अलीबाग",
  delhi: "दिल्ली",
  mumbai: "मुंबई",
  bengaluru: "बेंगलुरु",
  hyderabad: "हैदराबाद",
  pune: "पुणे",
  chennai: "चेन्नई",
  kolkata: "कोलकाता",
};

const pick = (l: Language, en: string, hinglish: string, hi: string) =>
  l === "Hindi" ? hi : l === "Hinglish" ? hinglish : en;

/** Everything Avara says while planning, in three languages. Copy lives here so the rules stay free of it. */
export const voice = (l: Language) => {
  const t = (en: string, hinglish: string, hi: string) => pick(l, en, hinglish, hi);
  const days = (n: number) => t(plural(n, "day"), `${n} din`, `${n} दिन`);
  return {
    /** A place or city name in the script of the reply. */
    place: (id: string, name: string) => (l === "Hindi" ? (PLACES_HI[id] ?? name) : name),
    list: (names: string[]) =>
      names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${t("and", "aur", "और")} ${names.at(-1)}`,
    hello: t(
      "Hey! Where are we running off to? A place, a mood or just a budget is enough to start.",
      "Namaste! Batao, kahan bhaagna hai? Jagah, mood ya sirf budget, kuch bhi chalega.",
      "नमस्ते! बताइए, कहाँ भागना है? जगह, मूड या सिर्फ़ बजट, इतना काफ़ी है।",
    ),
    compare: (names: string) =>
      t(
        `Here's ${names}, side by side. Costs are rough and per person.`,
        `Lo, ${names} ek saath. Kharcha per person hai, thoda upar neeche ho sakta hai.`,
        `${names} एक साथ देखिए। ख़र्च प्रति व्यक्ति है और अनुमान है।`,
      ),
    date: (budget?: number) =>
      t(
        `A date! I have a proper planner for that. Tell it your city${budget ? ` and your ${money(budget)} budget` : ""}, and it will line up the evening.`,
        `Date! Uske liye alag planner hai. City${budget ? ` aur ${money(budget)} ka budget` : ""} batao, shaam set ho jayegi.`,
        `डेट! उसके लिए अलग प्लानर है। शहर${budget ? ` और ${money(budget)} का बजट` : ""} बताइए, शाम तैयार हो जाएगी।`,
      ),
    nearby: t(
      "For a few free hours, the nearby page is quicker than I am. Pick your city, time and budget there.",
      "Kuch ghanton ke liye nearby page mujhse bhi tez hai. City, time aur budget wahan chuno.",
      "कुछ घंटों के लिए ‘नज़दीक’ वाला पेज मुझसे भी तेज़ है। वहाँ शहर, समय और बजट चुनिए।",
    ),
    options: (peace: boolean, budget?: number, n?: number) =>
      t(
        `${peace ? "Fair. You've earned it." : "Got it."} Three places that fit${budget ? ` around ${money(budget)}` : ""}${n ? ` for ${days(n)}` : ""}. Pick one and I'll plan the days.`,
        `${peace ? "Banta hai." : "Samajh gaya."} Teen jagah jo fit hoti hain${budget ? `, ${money(budget)} ke aas paas` : ""}${n ? `, ${days(n)} ke liye` : ""}. Ek chuno, din main plan karta hoon.`,
        `${peace ? "बिलकुल, आपका हक़ है।" : "समझ गया।"} तीन जगहें जो जमती हैं${budget ? `, ${money(budget)} के आसपास` : ""}${n ? `, ${days(n)} के लिए` : ""}। एक चुनिए, दिन मैं प्लान करता हूँ।`,
      ),
    surprise: (name: string) =>
      t(
        `${name}. Don't argue, just pack.`,
        `${name}. Behes nahi, bas bag pack karo.`,
        `${name}। बहस नहीं, बस बैग पैक कीजिए।`,
      ),
    ready: (n: number, names: string, note: string) =>
      t(
        `Here's ${days(n)} in ${names}. ${note}`,
        `Lo ji, ${n} din ka ${names} plan ready hai.`,
        `लीजिए, ${names} का ${n} दिन का प्लान तैयार है।`,
      ),
    estimate: (total: number, people: number) =>
      t(
        `I estimate ${money(total)} for ${people === 1 ? "one" : people}, travel from home included.`,
        `Andaza ${money(total)} ka hai, ${people === 1 ? "ek" : people} log ke liye, ghar se aana jaana mila ke.`,
        `अनुमान ${money(total)} का है, ${people === 1 ? "एक" : people} लोग के लिए, घर से आना-जाना मिलाकर।`,
      ),
    usual: (inside: boolean, amount: number) =>
      inside
        ? t("That's inside your usual budget.", "Tumhare usual budget ke andar hai.", "यह आपके आम बजट के अंदर है।")
        : t(
            `That's more than your usual ${money(amount)} a head.`,
            `Tumhare usual ${money(amount)} per head se zyada hai.`,
            `यह आपके आम ${money(amount)} प्रति व्यक्ति से ज़्यादा है।`,
          ),
    under: (total: number, left: number, limit: number) =>
      t(
        `It comes to about ${money(total)}, which leaves ${money(left)} of your ${money(limit)}.`,
        `Kareeb ${money(total)} lagenge, yaani ${money(limit)} mein se ${money(left)} bachenge.`,
        `क़रीब ${money(total)} लगेंगे, यानी ${money(limit)} में से ${money(left)} बचेंगे।`,
      ),
    over: (total: number, by: number) =>
      t(
        `Honestly, it comes to about ${money(total)}, which is ${money(by)} over.`,
        `Sach bolun to ${money(total)} lagenge, budget se ${money(by)} zyada.`,
        `सच कहूँ तो ${money(total)} लगेंगे, बजट से ${money(by)} ज़्यादा।`,
      ),
    flights: (city: string, cost: number) =>
      t(
        `Flights from ${city} are ${money(cost)} of that.`,
        `Isme se ${money(cost)} to ${city} se flights ke hain.`,
        `इसमें से ${money(cost)} तो ${city} से फ़्लाइट के हैं।`,
      ),
    instead: (name: string, cost: number) =>
      t(
        `${name} would fit, at about ${money(cost)}.`,
        `${name} fit ho jayega, kareeb ${money(cost)} mein.`,
        `${name} फ़िट हो जाएगा, क़रीब ${money(cost)} में।`,
      ),
    fewer: t(
      "Fewer days or a closer place would fix that.",
      "Din kam karo ya paas ki jagah chuno.",
      "दिन कम कर दें या पास की जगह चुनें।",
    ),
    season: (when: string) =>
      t(
        `One thing: it's not peak season. ${when}`,
        "Ek baat: abhi season nahi hai, bheed kam milegi par mausam check kar lena.",
        "एक बात: अभी सीज़न नहीं है। भीड़ कम मिलेगी, पर मौसम देख लीजिएगा।",
      ),
    change: t(
      "Change anything on the plan, or just tell me.",
      "Plan mein kuch bhi badlo, ya bas mujhe bol do.",
      "प्लान में कुछ भी बदलिए, या बस मुझे बता दीजिए।",
    ),
    stopped: t(
      "Stopped. Say the word when you want to pick it up again.",
      "Ruk gaya. Jab mann ho, bol dena.",
      "रुक गया। जब मन हो, बता दीजिए।",
    ),
    lost: t(
      "I lost the signal halfway through. Want to try that again?",
      "Beech mein signal chala gaya. Phir se try karein?",
      "बीच में सिग्नल चला गया। फिर से कोशिश करें?",
    ),

    /* Edits to a plan. `change` is the price difference, already worded by delta(). */
    delta: (d: number) =>
      d === 0
        ? ""
        : ` ${d < 0 ? t(`That is ${money(-d)} less than before.`, `Pehle se ${money(-d)} kam.`, `पहले से ${money(-d)} कम।`) : t(`That is ${money(d)} more than before.`, `Pehle se ${money(d)} zyada.`, `पहले से ${money(d)} ज़्यादा।`)}`,
    noDay: (n: string, have: number) =>
      t(
        `I can't find a day ${n} to remove. You have ${have}.`,
        `Day ${n} mila nahi. Abhi ${have} din hain.`,
        `दिन ${n} मिला नहीं। अभी ${have} दिन हैं।`,
      ),
    dayGone: (n: string, left: number, change: string) =>
      t(
        `Day ${n} is gone. You're at ${days(left)} now.${change}`,
        `Day ${n} hata diya. Ab ${left} din hain.${change}`,
        `दिन ${n} हटा दिया। अब ${left} दिन हैं।${change}`,
      ),
    itemGone: (title: string, change: string) =>
      t(
        `Took out "${title}". More room to wander.${change}`,
        `"${title}" hata diya. Ab ghoomne ki jagah zyada.${change}`,
        `“${title}” हटा दिया। अब घूमने का समय ज़्यादा।${change}`,
      ),
    noItem: t(
      "I couldn't spot that in the plan. Try the name as it appears on the itinerary, or use the bin icon next to it.",
      "Plan mein wo mila nahi. Jo naam likha hai wahi try karo, ya uske saath wala bin icon dabao.",
      "प्लान में वह मिला नहीं। जो नाम लिखा है वही आज़माइए, या उसके पास वाला बिन आइकन दबाइए।",
    ),
    dayAdded: (n: number, change: string) =>
      t(
        `Added a day before you head home. ${days(n)} in total.${change}`,
        `Ghar lautne se pehle ek din aur. Total ${n} din.${change}`,
        `घर लौटने से पहले एक दिन और। कुल ${n} दिन।${change}`,
      ),
    already: (name: string) =>
      t(
        `You're already going to ${name}. Good choice.`,
        `${name} to ja hi rahe ho. Badhiya choice.`,
        `${name} तो जा ही रहे हैं। बढ़िया पसंद।`,
      ),
    swapped: (from: string, to: string, change: string) =>
      t(
        `Swapped ${from} for ${to} and rebuilt the days around it.${change}`,
        `${from} ki jagah ${to}. Din naye sire se bana diye.${change}`,
        `${from} की जगह ${to}। दिन नए सिरे से बना दिए।${change}`,
      ),
    stopAdded: (name: string, change: string) =>
      t(
        `Added ${name} with two extra days.${change}`,
        `${name} jod diya, do din aur ke saath.${change}`,
        `${name} जोड़ दिया, दो दिन और के साथ।${change}`,
      ),
    fits: (limit: number, left: number) =>
      t(
        `Reworked it for ${money(limit)}. There's ${money(left)} left for impulse decisions.`,
        `${money(limit)} mein fit kar diya. ${money(left)} bache hain, mann ki cheezon ke liye.`,
        `${money(limit)} में फ़िट कर दिया। मन की चीज़ों के लिए ${money(left)} बचे हैं।`,
      ),
    tight: (limit: number, over: number) =>
      t(
        `I trimmed what I could, but this one still runs ${money(over)} over ${money(limit)}. A closer place or one less day would do it.`,
        `Jitna kam ho sakta tha kiya, phir bhi ${money(limit)} se ${money(over)} zyada hai. Paas ki jagah ya ek din kam karo.`,
        `जितना हो सका कम किया, फिर भी ${money(limit)} से ${money(over)} ज़्यादा है। पास की जगह या एक दिन कम कर दें।`,
      ),
    nowDays: (n: number, change: string) =>
      t(`Now it's ${days(n)}.${change}`, `Ab ${n} din ka hai.${change}`, `अब ${n} दिन का है।${change}`),
    cheaper: (change: string) =>
      t(
        `Moved you to simpler stays.${change}`,
        `Simple stays pe shift kar diya.${change}`,
        `सादे स्टे पर शिफ़्ट कर दिया।${change}`,
      ),
    cheapest: t(
      "This is already on the simplest stays. Removing a paid activity or a day would save more.",
      "Ye pehle se sabse simple stays pe hai. Ek paid activity ya ek din hatao to aur bachega.",
      "यह पहले से सबसे सादे स्टे पर है। एक पेड ऐक्टिविटी या एक दिन हटाएँ तो और बचेगा।",
    ),
    nicer: (change: string) =>
      t(`Upgraded the stays.${change}`, `Stays upgrade kar diye.${change}`, `स्टे अपग्रेड कर दिए।${change}`),
    nicest: t(
      "You're already on the nicest stays I'd plan for.",
      "Isse achhe stays main plan nahi karta. Pehle se top pe ho.",
      "इससे अच्छे स्टे मैं प्लान नहीं करता। आप पहले से सबसे ऊपर हैं।",
    ),
    looser: (change: string) =>
      t(
        `Loosened it up. Fewer things, longer lunches.${change}`,
        `Thoda dheela kar diya. Kam cheezein, lambe lunch.${change}`,
        `थोड़ा ढीला कर दिया। कम चीज़ें, लंबे लंच।${change}`,
      ),
    more: (n: number, change: string) =>
      t(
        `Added ${n === 1 ? "one more thing" : "a couple more things"} along those lines.${change}`,
        `Usi type ki ${n === 1 ? "ek cheez" : "do cheezein"} aur daal di.${change}`,
        `उसी तरह की ${n === 1 ? "एक चीज़" : "दो चीज़ें"} और जोड़ दीं।${change}`,
      ),
    noMore: t(
      "I've used up everything I know there. Add your own with the button under any day.",
      "Wahan jo pata tha sab daal diya. Kisi bhi din ke neeche button se apna add karo.",
      "वहाँ का जो पता था सब डाल दिया। किसी भी दिन के नीचे वाले बटन से अपना जोड़िए।",
    ),
  };
};
export type Voice = ReturnType<typeof voice>;
