"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { DeleteAccount } from "@/components/account/delete-account";
import { Fault } from "@/components/account/fault";
import { NoAccounts } from "@/components/account/no-accounts";
import { SignOut } from "@/components/account/sign-out";
import { SyncNote } from "@/components/account/sync-note";
import { Button, ButtonLink } from "@/components/ui/button";
import { Failure, Skeletons } from "@/components/ui/feedback";
import { useMe } from "@/hooks/use-account";
import { listOf } from "@/lib/format";
import { takeOut } from "@/lib/take-out";
import { api } from "@/services";
import { useAvara } from "@/store";
import type { AccountDetails, ConsentRecord, User } from "@/types";
import { EDITIONS } from "@/data/legal";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const ABOUT: Record<ConsentRecord["about"], string> = {
  terms: "Terms and privacy policy",
  personalise: "Personal suggestions",
  shareTripsByLink: "Share trips by link",
  agencyContact: "Follow-ups from agencies",
  analytics: "Anonymous usage data",
  location: "Location for Near me",
};
const WAY = { password: "your email and a password", google: "Google" };

/** Asks for one email to be sent, and says what happened. */
function SendEmail({
  label,
  done,
  send,
}: {
  label: string;
  done: string;
  send: () => ReturnType<typeof api.auth.sendConfirmation>;
}) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle"),
    [fault, setFault] = useState<string>();
  if (state === "sent")
    return (
      <p role="status" className="font-semibold text-ocean-deep">
        {done}
      </p>
    );
  return (
    <div className="space-y-3">
      <Fault>{fault}</Fault>
      <Button
        small
        look="paper"
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          setFault(undefined);
          const r = await send();
          setState(r.ok ? "sent" : "idle");
          if (!r.ok) setFault(r.message);
        }}
      >
        {state === "busy" ? "Sending..." : label}
      </Button>
    </div>
  );
}

function SigningIn({ user, details }: { user: User; details: AccountDetails }) {
  return (
    <dl className="mt-4 divide-y divide-dashed divide-[#c9b988]">
      <div className="py-4">
        <dt className="font-semibold">Email</dt>
        <dd className="mt-0.5 space-y-3">
          <p className="[overflow-wrap:anywhere]">
            {user.email}
            {details.confirmed ? ", confirmed" : ""}
          </p>
          {!details.confirmed && (
            <>
              <p className="text-ink-soft">
                Not confirmed yet. We sent a link when you signed up, and pressing it tells us we can reach you there.
              </p>
              <SendEmail
                label="Send the link again"
                done="On its way. Look in spam too."
                send={() => api.auth.sendConfirmation()}
              />
            </>
          )}
        </dd>
      </div>
      <div className="py-4">
        <dt className="font-semibold">How you sign in</dt>
        <dd className="mt-0.5 space-y-3">
          <p>With {listOf(details.ways.map((w) => WAY[w]))}.</p>
          {details.ways.includes("password") && (
            <SendEmail
              label="Change my password"
              done={`We've sent a link to ${user.email}. Choose a new one there.`}
              send={() => api.auth.sendReset(user.email)}
            />
          )}
        </dd>
      </div>
    </dl>
  );
}

function Agreed({ who }: { who: string }) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["consents", who],
    queryFn: () => api.account.consents(who),
    staleTime: 0,
  });
  if (isError || (data && !data.ok)) return <Failure what="this list" retry={() => void refetch()} />;
  if (!data) return <Skeletons n={2} className="mt-4 space-y-3" item="h-14" />;
  return (
    <ul className="mt-3 divide-y divide-dashed divide-[#c9b988]">
      {[...data.data].reverse().map((c) => (
        <li key={c.id} className="py-3">
          <p className="font-semibold">
            {c.about === "terms"
              ? `${ABOUT.terms}, ${EDITIONS[c.edition] ?? c.edition}`
              : `${ABOUT[c.about]}: ${c.given ? "on" : "off"}`}
          </p>
          <p className="text-ink-soft">
            {c.about === "terms" ? "Accepted" : "Changed"} {when(c.at)}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Mine({ user }: { user: User }) {
  const state = useAvara((s) => s.sync.state),
    setUser = useAvara((s) => s.setUser),
    closed = state === "closed";
  const { data, isError, refetch } = useQuery({
    queryKey: ["account", user.id],
    queryFn: () => api.account.details(user.id),
    staleTime: 0,
  });
  const fresh = data?.ok ? data.data.user : null;
  // The name may have been changed on another device.
  useEffect(() => {
    if (fresh && (fresh.name !== user.name || fresh.email !== user.email)) setUser(fresh);
  }, [fresh, user, setUser]);

  return (
    <div className="space-y-14">
      <section aria-labelledby="who">
        <h2 id="who" className="h-md text-teal">
          Signed in as {user.name}
        </h2>
        {isError || (data && !data.ok) ? (
          <Failure what="your account" retry={() => void refetch()} />
        ) : !data?.ok ? (
          <Skeletons n={2} className="mt-4 space-y-3" item="h-20" />
        ) : (
          <SigningIn user={user} details={data.data} />
        )}
        <div className="mt-4">
          <SignOut />
        </div>
      </section>
      <section aria-labelledby="saving">
        <h2 id="saving" className="h-md text-teal">
          What&rsquo;s saved
        </h2>
        {!closed && (
          <p className="mt-2">
            Trips, saved places, outings, preferences and permissions are in your account, so they follow you to any
            browser you sign in to. Conversations, practice bookings and agency requests stay in this one.
          </p>
        )}
        <SyncNote className="mt-4" />
        {state === "refused" && (
          <p className="mt-3">
            Reload the page first, since a newer version may know what to do. If it still won&rsquo;t go, download a
            copy below so you have it either way.
          </p>
        )}
        {!closed && (
          <Button
            small
            look="paper"
            className="mt-4"
            disabled={state === "saving" || state === "opening"}
            onClick={() => void import("@/store/sync").then((m) => m.check())}
          >
            <RefreshCw size={17} strokeWidth={2.4} aria-hidden /> Check now
          </Button>
        )}
      </section>
      <section aria-labelledby="agreed">
        <h2 id="agreed" className="h-md text-teal">
          What you&rsquo;ve agreed to
        </h2>
        <p className="mt-2">
          Newest first. Change your mind in{" "}
          <Link href="/settings/privacy" className="link font-semibold">
            privacy settings
          </Link>
          .
        </p>
        <Agreed who={user.id} />
      </section>
      <section aria-labelledby="leaving">
        <h2 id="leaving" className="h-md text-teal">
          Your copy, and the way out
        </h2>
        <p className="mt-2">
          The download holds everything in your account and in this browser, in a file you can read. Deleting takes it
          all away, here and there.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button look="paper" onClick={() => void takeOut()}>
            <Download size={18} strokeWidth={2.3} aria-hidden /> Download a copy
          </Button>
          {data?.ok && <DeleteAccount user={user} ways={data.data.ways} />}
        </div>
      </section>
    </div>
  );
}

export function AccountSettings() {
  const hydrated = useAvara((s) => s.hydrated),
    me = useMe();
  if (!api.auth.connected)
    return (
      <section aria-labelledby="who">
        <h2 id="who" className="h-md mb-3 text-teal">
          Account
        </h2>
        <NoAccounts>Everything you save stays in this browser, so there&rsquo;s nothing to sign in to yet.</NoAccounts>
      </section>
    );
  if (!hydrated) return <Skeletons n={3} className="space-y-6" item="h-40" />;
  if (me) return <Mine user={me} />;
  return (
    <section aria-labelledby="who">
      <h2 id="who" className="h-md text-teal">
        You&rsquo;re not signed in
      </h2>
      <p className="mt-2">
        You don&rsquo;t have to be. With an account, your trips and saved places are on every device you sign in to, and
        clearing this browser doesn&rsquo;t lose them.
      </p>
      <SyncNote className="mt-4" />
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/sign-up">Create an account</ButtonLink>
        <ButtonLink look="paper" href="/sign-in">
          Sign in
        </ButtonLink>
      </div>
    </section>
  );
}
