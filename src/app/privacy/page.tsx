import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type Clause } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What this version of Avara keeps, where it keeps it, and how to delete it.",
};

const clauses: Clause[] = [
  {
    id: "short",
    title: "The short version",
    body: (
      <>
        <p>
          This version of Avara runs in your browser. What you type, save and plan stays on your device. We don&rsquo;t
          receive it, so we can&rsquo;t read it, sell it or lose it.
        </p>
      </>
    ),
  },
  {
    id: "kept",
    title: "What is kept, and where",
    body: (
      <>
        <p>Your browser&rsquo;s local storage holds:</p>
        <ul>
          <li>Trips, notes and packing lists.</li>
          <li>Saved places and collections.</li>
          <li>Conversations with the planner.</li>
          <li>Practice bookings and quotation requests, including the contact details you typed into them.</li>
          <li>Your demo profile, travel preferences and settings.</li>
        </ul>
        <p>Passwords are never stored. The sign-in form throws yours away as soon as you press the button.</p>
      </>
    ),
  },
  {
    id: "location",
    title: "Your location",
    body: (
      <>
        <p>
          We ask only when you tap &ldquo;Near me&rdquo;, and your browser asks again. Your position is compared with a
          list of seven cities on your own device, and then it&rsquo;s forgotten. Only the city you end up with is kept.
        </p>
      </>
    ),
  },
  {
    id: "links",
    title: "Trips you share",
    body: (
      <>
        <p>
          Sharing is off until you switch it on. A shared link carries the plan inside the address itself: the places,
          days, dates and number of people. It leaves out your notes, your packing list and your budget limit. Anyone
          who has the link can open it, and it can&rsquo;t be recalled.
        </p>
      </>
    ),
  },
  {
    id: "others",
    title: "Other companies",
    body: (
      <>
        <p>
          There are no analytics, adverts or third-party scripts here. Fonts and photographs come from the same place as
          the page. A &ldquo;Directions&rdquo; link opens Google Maps, which then has its own policy.
        </p>
        <p>
          Like any website, this one is delivered by a hosting company: Google Firebase for the main address, GitHub for
          the copy. They see the IP address of whoever opens a page and keep it for a while to spot abuse.
        </p>
      </>
    ),
  },
  {
    id: "later",
    title: "When Avara goes live",
    body: (
      <>
        <p>
          Accounts, bookings and agency requests will need a server, and this page will change before they&rsquo;re
          switched on. Contact details will go to an agency only for a request you send, and only if you tick the box
          each time.
        </p>
      </>
    ),
  },
  {
    id: "yours",
    title: "Your choices",
    body: (
      <>
        <p>
          You can{" "}
          <Link href="/settings#data" className="link font-semibold">
            download or erase everything
          </Link>{" "}
          and change each{" "}
          <Link href="/settings/privacy" className="link font-semibold">
            permission
          </Link>{" "}
          whenever you like. Clearing your browser data for this site does the same.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy policy" lead="Short, because there isn't much to tell." clauses={clauses} />;
}
