/**
 * The services around Avara. Nothing here is detected: when one is really connected, change its line by hand.
 * `href` is where the owner looks after it.
 */
export interface Connection {
  name: string;
  does: string;
  on: boolean;
  next?: string;
  href?: string;
}
export const CONNECTIONS: Connection[] = [
  {
    name: "Firebase",
    does: "Accounts, saved trips and this panel's data.",
    on: true,
    href: "https://console.firebase.google.com/project/avaraa/overview",
  },
  {
    name: "Google Analytics",
    does: "Counts visitors without an account, and shows which posts, searches and adverts brought them.",
    on: false,
    next: "Turn on Analytics in the Firebase project, then add a yes or no question to the website. Nothing may be counted before someone says yes.",
  },
  {
    name: "Google Play",
    does: "The Android app.",
    on: false,
    next: "A developer account in the company's name, and an app to put in it.",
  },
  {
    name: "App Store",
    does: "The iPhone app.",
    on: false,
    next: "An Apple developer account, after the Android app has shown that people keep using it.",
  },
  {
    name: "Payments",
    does: "Taking money for bookings and sending businesses their share.",
    on: false,
    next: "Decide what Avara charges for first. Then pick a licensed payment company that can split a payment.",
  },
  {
    name: "Trip planner",
    does: "Real answers from an AI model instead of the built-in sample planner.",
    on: false,
    next: "Needs a small server, so the key stays secret and each person has a daily limit.",
  },
];
