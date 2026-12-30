"use client";
import { useState } from "react";
import { Download, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { localOnly, portable, useMe } from "@/hooks/use-account";
import { plural } from "@/lib/format";
import { takeOut } from "@/lib/take-out";
import { useAvara } from "@/store";
import { Fault } from "./fault";

/** Signs out, after saying what that does to this browser when it does anything worth knowing about. */
export function SignOut({ className }: { className?: string }) {
  const me = useMe(),
    here = useAvara(localOnly),
    aside = useAvara((s) => (s.aside ? portable(s.aside) : "")),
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
    const { signOut } = await import("@/store/sync"),
      r = await signOut(anyway);
    setBusy(false);
    if (!r.ok) return setFault(r.message);
    if (r.data.waiting) {
      setWaiting(r.data.waiting);
      return setAsk("unsaved");
    }
    setAsk(null);
    toast("Signed out");
  };
  const start = () => {
    if (me.provenance === "demo") {
      setUser(null);
      toast("Signed out", { label: "Undo", run: () => setUser(me) });
    } else if (here || aside) setAsk("clear");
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
        title={ask === "unsaved" ? "Not everything is saved yet" : "Sign out of this browser?"}
      >
        {ask === "unsaved" ? (
          <p>
            {plural(waiting, "change")} {waiting === 1 ? "hasn't" : "haven't"} reached your account. If you sign out
            now, {waiting === 1 ? "it's" : "they're"} gone.
          </p>
        ) : (
          <>
            <p>Your trips, saved places and preferences stay in your account, and this browser forgets them.</p>
            {here && (
              <p className="mt-3">
                It also clears <strong>{here}</strong> for good. That was only ever in this browser.
              </p>
            )}
            {aside && <p className="mt-3">What was here before you signed in comes back: {aside}.</p>}
          </>
        )}
        <div className="mt-4 empty:hidden">
          <Fault>{fault}</Fault>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {ask === "unsaved" ? (
            <>
              <Button look="teal" disabled={busy} onClick={() => void leave()}>
                {busy ? "Trying..." : "Try again"}
              </Button>
              <Button look="paper" className="text-sunset-deep!" disabled={busy} onClick={() => void leave(true)}>
                Sign out anyway
              </Button>
            </>
          ) : (
            <Button look="teal" disabled={busy} onClick={() => void leave()}>
              {busy ? "Signing out..." : "Sign out"}
            </Button>
          )}
          <Button look="ghost" onClick={() => void takeOut()}>
            <Download size={18} strokeWidth={2.3} aria-hidden /> Download a copy
          </Button>
        </div>
      </Dialog>
    </>
  );
}
