"use client";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { localOnly, portable, useEverything, useMe } from "@/hooks/use-account";
import { plural } from "@/lib/format";
import { useAvara } from "@/store";
import { signOut } from "@/store/late";
import { DownloadCopy } from "./download-copy";
import { Fault } from "./fault";

/** Signs out, after saying what that does to this browser when it does anything worth knowing about. */
export function SignOut({ className }: { className?: string }) {
  const me = useMe(),
    here = useAvara(localOnly),
    everything = useEverything(),
    aside = useAvara((s) => (s.aside ? portable(s.aside) : "")),
    // The account isn't there any more, so nothing here is kept anywhere else.
    closed = useAvara((s) => s.sync.state === "closed"),
    setUser = useAvara((s) => s.setUser),
    toast = useAvara((s) => s.toast);
  const [ask, setAsk] = useState<"clear" | "unsaved" | null>(null),
    [waiting, setWaiting] = useState(0),
    [busy, setBusy] = useState(false),
    [fault, setFault] = useState<string>();
  if (!me) return null;

  const leave = async (anyway = false) => {
    setBusy(true);
    setFault(undefined);
    const r = await signOut(anyway);
    setBusy(false);
    if (!r.ok) return ask ? setFault(r.message) : toast(r.message);
    setWaiting(r.data.waiting);
    setAsk(r.data.waiting ? "unsaved" : null);
  };
  const start = () => {
    setFault(undefined);
    if (me.provenance === "demo") {
      setUser(null);
      toast("Signed out", { label: "Undo", run: () => setUser(me) });
    } else if (!closed && (here || aside)) setAsk("clear");
    else void leave();
  };
  return (
    <>
      <Button look="paper" className={className} onClick={start} disabled={busy}>
        <LogOut size={18} strokeWidth={2.3} aria-hidden /> {busy ? "Signing out..." : "Sign out"}
      </Button>
      <Dialog
        open={!!ask}
        onClose={() => setAsk(null)}
        title={
          ask !== "unsaved"
            ? "Sign out of this browser?"
            : closed
              ? "This is the only copy"
              : "Not everything is saved yet"
        }
      >
        {ask !== "unsaved" ? (
          <>
            <p>Your trips, saved places and preferences stay in your account, and this browser forgets them.</p>
            {here && (
              <p className="mt-3">
                It also clears <strong>{here}</strong> for good. That was only ever in this browser.
              </p>
            )}
            {aside && <p className="mt-3">What was here before you signed in comes back: {aside}.</p>}
          </>
        ) : closed ? (
          <p>
            Your account isn&rsquo;t open any more, so this browser has the only copy of{" "}
            <strong>{everything || "your preferences"}</strong>. If you sign out now, it&rsquo;s gone.
          </p>
        ) : (
          <p>
            {plural(waiting, "change")} {waiting === 1 ? "hasn't" : "haven't"} reached your account. If you sign out
            now, {waiting === 1 ? "it's" : "they're"} gone.
          </p>
        )}
        <div className="mt-4 empty:hidden">
          <Fault>{fault}</Fault>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {ask !== "unsaved" ? (
            <Button look="teal" disabled={busy} onClick={() => void leave()}>
              {busy ? "Signing out..." : "Sign out"}
            </Button>
          ) : (
            <>
              {closed ? (
                <ButtonLink look="teal" href="/sign-in">
                  Open it again
                </ButtonLink>
              ) : (
                <Button look="teal" disabled={busy} onClick={() => void leave()}>
                  {busy ? "Trying..." : "Try again"}
                </Button>
              )}
              <Button look="paper" className="text-sunset-deep!" disabled={busy} onClick={() => void leave(true)}>
                Sign out anyway
              </Button>
            </>
          )}
          <DownloadCopy look="ghost" />
        </div>
      </Dialog>
    </>
  );
}
