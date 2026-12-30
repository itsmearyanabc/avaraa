import { HAS_ACCOUNTS } from "@/lib/accounts";

export interface HelpItem {
  q: string;
  a: string;
  link?: [label: string, href: string];
}
/** Questions and answers for the help page. Everything here describes how this build behaves today. */
export const help: { id: string; title: string; items: HelpItem[] }[] = [
  {
    id: "planning",
    title: "Planning a trip",
    items: [
      {
        q: "How do I start?",
        a: 'Say what you want in one sentence, like "3 days in Goa under ₹15,000". A place, a mood or a budget is enough. Avara asks for the rest only if it matters.',
        link: ["Open the planner", "/plan"],
      },
      {
        q: "Can I write in Hindi?",
        a: "Yes. Hindi, Hinglish and English all work, and Avara answers in the one you used. You can also pick a default in settings.",
        link: ["Choose a language", "/settings"],
      },
      {
        q: "How are the costs worked out?",
        a: "Travel is estimated from the distance and the usual way of getting there. Stays, food and getting around come from typical daily costs for each place, and activities are priced one by one. They're estimates, not quotes.",
      },
      {
        q: "Can I change a plan?",
        a: 'Every part of it. Drag activities around, add or remove days, swap a destination, or tell Avara "make it cheaper" and it reworks the plan.',
      },
      {
        q: "Why is my plan over budget?",
        a: "Usually it's the flight. Avara tells you when that happens and names somewhere similar that fits. Changing your home city or taking a day off helps too.",
      },
    ],
  },
  {
    id: "keeping",
    title: "Saving and sharing",
    items: [
      {
        q: "Where do saved places go?",
        a: "Into your scrapbook. You can sort them into collections and turn a collection into a plan.",
        link: ["See saved places", "/saved"],
      },
      {
        q: "Who can see a trip I share?",
        a: "Anyone with the link. The plan travels inside the link itself, without your notes, packing list or budget limit. A link can't be taken back once it's sent.",
        link: ["Sharing settings", "/settings/privacy"],
      },
      {
        q: "Can I take a plan offline?",
        a: "Yes. Open the trip and choose Export for a PDF, a calendar file or plain text.",
        link: ["Your trips", "/my-trips"],
      },
    ],
  },
  {
    id: "booking",
    title: "Stays, events and agencies",
    items: [
      {
        q: "Can I book something?",
        a: "Not yet. The stays, events and agencies here are invented, to show how booking will feel. You can go through every step, and nothing is charged or reserved.",
      },
      {
        q: 'What does "Verified (demo)" mean?',
        a: "It shows where a real check would appear. No business has been checked for this demo, so treat the badge as a placeholder.",
        link: ["How checks will work", "/safety"],
      },
      {
        q: "What happens when I ask for a quotation?",
        a: "Your request is saved in this browser. It isn't sent to anyone, and the quotations you can compare are samples.",
        link: ["Your requests", "/bookings?tab=requests"],
      },
    ],
  },
  {
    id: "account",
    title: "Account and data",
    items: [
      {
        q: "Do I need an account?",
        a: HAS_ACCOUNTS
          ? "No. Everything works without one. With an account, your trips and saved places are on every device you sign in to."
          : "No. Everything works without one. Accounts aren't connected in this build, so signing up only makes a demo profile on your device.",
        ...(HAS_ACCOUNTS && { link: ["Create an account", "/sign-up"] as [string, string] }),
      },
      {
        q: "Where is my data?",
        a: HAS_ACCOUNTS
          ? "In this browser and nowhere else, until you sign in. After that your trips, saved places and preferences are in your account too. Conversations with the planner never leave the browser."
          : "In this browser and nowhere else. If you clear your browser data or switch devices, it's gone.",
        link: ["Download or erase it", "/settings#data"],
      },
      ...(HAS_ACCOUNTS
        ? [
            {
              q: "How do I change or reset my password?",
              a: "We email you a link, and you choose a new one there. If you sign in with Google, there's no password here to change.",
              link: ["Send me a link", "/forgot-password"] as [string, string],
            },
            {
              q: "How do I delete my account?",
              a: "In account settings, whenever you like, without asking us. Everything in it goes straight away, so download a copy first if you might want it.",
              link: ["Account settings", "/settings/account"] as [string, string],
            },
          ]
        : []),
      {
        q: "Does Avara track me?",
        a: HAS_ACCOUNTS
          ? "No. There are no ads here and nothing from an analytics company. We count your visits ourselves, only if you said yes. Google's sign-in script loads only if you choose to continue with Google."
          : "No. There are no analytics, ads or third-party scripts here.",
        link: ["Privacy policy", "/privacy"],
      },
    ],
  },
];
