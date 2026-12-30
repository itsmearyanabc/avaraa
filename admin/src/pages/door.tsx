/** Everything someone can meet before they are in: signing in, being turned away, and a database that isn't there. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import logo from "../../../public/brand/avara-logo-transparent.png";
import { Button } from "../ui/parts";

function Door({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${title} | Avara admin`;
    ref.current?.focus();
  }, [title]);
  return (
    <main className="on-dark grid min-h-dvh place-items-center bg-teal px-5 py-10 text-ivory">
      <div className="w-full max-w-md">
        <img src={logo} alt="Avara" width={470} height={297} className="mb-8 h-auto w-40" />
        <h1 ref={ref} tabIndex={-1} className="display text-4xl">
          {title}
        </h1>
        <div className="mt-4 grid justify-items-start gap-6 text-lg text-ivory/90">{children}</div>
      </div>
    </main>
  );
}

export function SignIn({ signIn }: { signIn: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  return (
    <Door title="For the Avara team">
      <p>
        Sign in with the Google account an owner added. Use one with two-step verification: this opens onto other
        people&rsquo;s details.
      </p>
      <Button
        look="lime"
        busy={busy}
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          await signIn().catch((e: { code?: string }) =>
            setFailed(!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e.code ?? "")),
          );
          setBusy(false);
        }}
      >
        Continue with Google
      </Button>
      {failed && (
        <p role="alert" className="font-bold text-sun">
          Google didn&rsquo;t let you in. If your browser blocked a window, allow it and try again.
        </p>
      )}
    </Door>
  );
}

export function NotOnTheTeam({ email, uid, leave }: { email: string; uid: string; leave: () => void }) {
  return (
    <Door title="You're not on the team">
      <p>
        <b>{email}</b> doesn&rsquo;t open this panel. If it should, ask an owner to add you.
      </p>
      <div className="w-full">
        <p>Setting up the first owner? The database needs this id:</p>
        <code className="mt-2 block rounded bg-teal-deep px-3 py-2 text-base break-all select-all">{uid}</code>
      </div>
      <Button look="lime" onClick={leave}>
        Use another account
      </Button>
    </Door>
  );
}

export const Opening = () => (
  <main className="on-dark grid min-h-dvh place-items-center bg-teal text-ivory">
    <p role="status" className="text-lg">
      Opening the panel&hellip;
    </p>
  </main>
);
export const NoDatabase = () => (
  <Door title="No database here">
    <p>
      The panel gets its settings from Firebase Hosting, so it only works at its own address. On your computer, run{" "}
      <code className="rounded bg-teal-deep px-1.5 py-0.5 text-base whitespace-nowrap">npm run dev</code> to see it with
      sample data.
    </p>
  </Door>
);
