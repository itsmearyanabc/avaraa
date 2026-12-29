/** National helplines. Checked against Ministry of Home Affairs, Ministry of Tourism, Ministry of Women and Child Development and india.gov.in pages in December 2026. */
export const helplines = [
  { number: "112", tel: "112", name: "Any emergency", note: "Police, fire and ambulance, anywhere in India." },
  { number: "1363", tel: "1363", name: "Tourist helpline", note: "Day and night, in 12 languages. Also 1800 111 363." },
  { number: "181", tel: "181", name: "Women's helpline", note: "Day and night, for emergencies and for advice." },
  {
    number: "1930",
    tel: "1930",
    name: "Online fraud",
    note: "Call quickly if you've paid someone you shouldn't have.",
  },
];

export const habits = [
  {
    title: "Before you go",
    art: "suitcase",
    list: [
      "Send your plan to one person who isn't coming.",
      "Check road, weather and permit news for the hills and the north-east.",
      "Book the first night. Improvise the rest.",
      "Keep photos of your ID and tickets offline.",
    ],
  },
  {
    title: "While you're there",
    art: "compass",
    list: [
      "Swim where the lifeguards are, and where the locals do.",
      "Give altitude a day before you ask anything of your legs.",
      "Agree on the fare before you sit down.",
      "Leave when it feels off. You don't owe anyone a reason.",
    ],
  },
  {
    title: "If it goes wrong",
    art: "tent",
    list: [
      "Call 112 first, then your person at home.",
      "Get to people and light: a shop, a station, a hotel lobby.",
      "For fraud, call 1930 and your bank straight away.",
      "Tell us afterwards, so we can look at the listing.",
    ],
  },
] as const;

export const reportKinds = [
  "A listing isn't what it said",
  "Someone made me feel unsafe",
  "I was asked to pay outside the app",
  "Wrong or outdated information",
  "Something else",
];

export const checked = [
  "Business registration",
  "Address and photos match",
  "Owner identity",
  "Fire and safety paperwork",
];
