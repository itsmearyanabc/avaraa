import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type Clause } from "@/components/legal/legal-page";
import { CONTACT } from "@/data/legal";
import { HAS_ACCOUNTS } from "@/lib/accounts";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What this version of Avara keeps, where it keeps it, and how to delete it.",
};

const Local = () => (
  <ul>
    <li>Conversations with the planner.</li>
    <li>Practice bookings and quotation requests, including the contact details you typed into them.</li>
  </ul>
);

/** What is true whether or not accounts are switched on. */
const location: Clause = {
  id: "location",
  title: "Your location",
  body: (
    <p>
      We ask only when you tap &ldquo;Near me&rdquo;, and your browser asks again. Your position is compared with a list
      of seven cities on your own device, and then it&rsquo;s forgotten. Only the city you end up with is kept.
    </p>
  ),
};
const links: Clause = {
  id: "links",
  title: "Trips you share",
  body: (
    <p>
      Sharing is off until you switch it on. A shared link carries the plan inside the address itself: the places, days,
      dates and number of people. It leaves out your notes, your packing list and your budget limit. Anyone who has the
      link can open it, and it can&rsquo;t be recalled.
    </p>
  ),
};
const Hosting = () => (
  <p>
    Like any website, this one is delivered by a hosting company: Google Firebase for the main address, GitHub for the
    copy. They see the IP address of whoever opens a page and keep it for a while to spot abuse.
  </p>
);

const withoutAccounts: Clause[] = [
  {
    id: "short",
    title: "The short version",
    body: (
      <p>
        This version of Avara runs in your browser. What you type, save and plan stays on your device. We don&rsquo;t
        receive it, so we can&rsquo;t read it, sell it or lose it.
      </p>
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
  location,
  links,
  {
    id: "others",
    title: "Other companies",
    body: (
      <>
        <p>
          There are no analytics, adverts or third-party scripts here. Fonts and photographs come from the same place as
          the page. A &ldquo;Directions&rdquo; link opens Google Maps, which then has its own policy.
        </p>
        <Hosting />
      </>
    ),
  },
  {
    id: "later",
    title: "When Avara goes live",
    body: (
      <p>
        Accounts, bookings and agency requests will need a server, and this page will change before they&rsquo;re
        switched on. Contact details will go to an agency only for a request you send, and only if you tick the box each
        time.
      </p>
    ),
  },
  {
    id: "yours",
    title: "Your choices",
    body: (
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
    ),
  },
];

const withAccounts: Clause[] = [
  {
    id: "short",
    title: "The short version",
    body: (
      <>
        <p>
          You don&rsquo;t need an account. Without one, what you type, save and plan stays in your browser and we never
          receive it.
        </p>
        <p>
          If you open an account, we keep your trips, saved places and preferences for you, so they&rsquo;re on every
          device you sign in to. We don&rsquo;t sell them or use them for adverts, and nobody else who uses Avara can
          see them. A few people on our team can see who you are, and can open your trips only for a reason they have to
          write down. You can download or delete the lot whenever you like.
        </p>
      </>
    ),
  },
  {
    id: "kept",
    title: "What stays in your browser",
    body: (
      <>
        <p>Without an account, everything does. With one, these still never leave it:</p>
        <Local />
        <p>
          While you&rsquo;re signed in, your browser also holds a copy of what&rsquo;s in your account and a key that
          keeps you signed in. Signing out clears all of it.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "What an account holds",
    body: (
      <>
        <ul>
          <li>Your name and email address, when you signed up, the week you joined, and when you last came by.</li>
          <li>Trips, with their notes and packing lists.</li>
          <li>Saved places, collections, evenings out and free afternoons.</li>
          <li>Your travel preferences, permissions and notification choices.</li>
          <li>What you agreed to, and when.</li>
          <li>Notes about your visits, only if you said yes to counting them.</li>
        </ul>
        <p>
          Your password goes straight to the sign-in service, which scrambles it before storing it. We can&rsquo;t read
          it. If you sign in with Google there&rsquo;s no password here at all. Google tells us your name, your email
          address and where your profile picture is, and we don&rsquo;t use the picture.
        </p>
        <p>
          We use this to show you your own things, to help you when you write to us, and to deal with accounts that harm
          others. Notes about visits only tell us whether Avara is any use. We send two kinds of email: a link to
          confirm your address when you sign up, and a link to choose a new password when you ask for one.
        </p>
      </>
    ),
  },
  {
    id: "where",
    title: "Where accounts are kept",
    body: (
      <>
        <p>
          On Google Firebase, which stores them on our behalf. Your name, email, trips, saved places and preferences are
          in Mumbai. The sign-in service, which also holds your name and email, and your scrambled password, runs in the
          United States. To spot abuse, it also notes the browser and the IP address you sign in from. It keeps those
          addresses for a few weeks.
        </p>
        <p>
          Everything is encrypted on its way there and while it&rsquo;s stored. Nobody else who uses Avara can open your
          account. The people who run Avara can reach the database to keep it working.
        </p>
      </>
    ),
  },
  {
    id: "team",
    title: "What our team can see",
    body: (
      <>
        <p>The people on our support team, and the owners of Avara, can see:</p>
        <ul>
          <li>Your name and email address, when you joined and when you last came by.</li>
          <li>Your travel preferences and permissions, and which terms you agreed to.</li>
          <li>Notes about your visits, if you said yes to counting them.</li>
        </ul>
        <p>
          Your trips, notes and saved places stay closed. To help you, or to look into harm, one of them can open yours
          for an hour, after writing down why. That is kept in a history nobody on the team can edit. They can also
          pause an account that harms others. You can still read, download and delete what&rsquo;s in a paused account.
        </p>
      </>
    ),
  },
  {
    id: "counting",
    title: "Counting visits",
    body: (
      <>
        <p>
          We ask when you open an account, and it stays off unless you say yes. Then, while you&rsquo;re signed in, we
          note which days you come by, the first time you save a place, keep a plan and finish a trip, and for each trip
          you keep: where, when, how many nights, how many people and what kind of group. Never its title, your notes or
          what you planned for each day.
        </p>
        <p>
          These notes are in your account, so they aren&rsquo;t anonymous. We use them to count how many people come
          back and which places they go to. Colleagues who only work with numbers can read the notes, but not whose they
          are by name. Turn off{" "}
          <Link href="/settings/privacy" className="link font-semibold">
            Count my visits
          </Link>{" "}
          and we delete them. The week you joined stays, because we count accounts either way.
        </p>
      </>
    ),
  },
  location,
  links,
  {
    id: "others",
    title: "Other companies",
    body: (
      <>
        <p>
          There are no adverts here, and nothing from an analytics company. Fonts and photographs come from the same
          place as the page. Your browser contacts Google Firebase only once you use an account, and loads
          Google&rsquo;s sign-in script only if you choose to continue with Google. A &ldquo;Directions&rdquo; link
          opens Google Maps. Google&rsquo;s own policy covers its sign-in window and its maps.
        </p>
        <Hosting />
      </>
    ),
  },
  {
    id: "delete",
    title: "Deleting your account",
    body: (
      <p>
        Do it yourself in{" "}
        <Link href="/settings/account#leaving" className="link font-semibold">
          account settings
        </Link>
        . Your trips, saved places, preferences, records and notes about visits leave the database straight away, and
        then the sign-in goes too. Google clears the sign-in details out of its systems, backups included, within 180
        days. If you change your mind halfway through signing up, press &ldquo;Stop, and forget me&rdquo; and we delete
        what we had by then. If our team ever paused your account or opened your trips, our own record of that stays:
        who did it, when, why, and your account number. It has no name or email address in it.
      </p>
    ),
  },
  {
    id: "age",
    title: "Under 18",
    body: (
      <p>
        Accounts are for people who are 18 or over. Anyone can plan without one, and then we don&rsquo;t receive
        anything about them.
      </p>
    ),
  },
  {
    id: "later",
    title: "What comes next",
    body: (
      <p>
        Bookings and agency requests aren&rsquo;t connected yet. This page will change before they are. Contact details
        will go to an agency only for a request you send, and only if you tick the box each time.
      </p>
    ),
  },
  {
    id: "yours",
    title: "Your choices",
    body: (
      <p>
        You can{" "}
        <Link href="/settings#data" className="link font-semibold">
          download or erase everything
        </Link>
        , see{" "}
        <Link href="/settings/account#agreed" className="link font-semibold">
          what you&rsquo;ve agreed to
        </Link>{" "}
        and change each{" "}
        <Link href="/settings/privacy" className="link font-semibold">
          permission
        </Link>{" "}
        whenever you like.
      </p>
    ),
  },
];

const contact: Clause = {
  id: "contact",
  title: "Ask us, or complain",
  body: (
    <p>
      Write to{" "}
      <a href={`mailto:${CONTACT}`} className="link font-semibold">
        {CONTACT}
      </a>{" "}
      about anything on this page, or to ask what we hold about you.
    </p>
  ),
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      lead={
        HAS_ACCOUNTS ? "What we keep, where, and how to get rid of it." : "Short, because there isn't much to tell."
      }
      clauses={HAS_ACCOUNTS ? [...withAccounts, ...(CONTACT ? [contact] : [])] : withoutAccounts}
    />
  );
}
