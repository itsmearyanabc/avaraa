"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { localOnly, portable } from "@/hooks/use-account";
import { useAvara } from "@/store";
import type { AccountDetails, User } from "@/types";
import { Fault } from "./fault";
import { PasswordField } from "./password-field";

/** Deleting an account, with a last look at what goes and a check that it really is them. */
export function DeleteAccount({ user, ways }: { user: User; ways: AccountDetails["ways"] }) {
  const [open, setOpen] = useState(false),
    [password, setPassword] = useState(""),
    [fault, setFault] = useState<string>(),
    [busy, setBusy] = useState(false),
    held = useAvara(portable),
    here = useAvara(localOnly),
    toast = useAvara((s) => s.toast),
    router = useRouter(),
    byPassword = ways.includes("password");
  const close = () => {
    if (busy) return;
    setOpen(false);
    setPassword("");
    setFault(undefined);
  };
  const go = async () => {
    if (byPassword && !password) return setFault("Type your password first.");
    setBusy(true);
    setFault(undefined);
    const { removeAccount } = await import("@/store/sync"),
      r = await removeAccount(user.id, byPassword ? password : undefined);
    setBusy(false);
    setPassword("");
    if (!r.ok) return setFault(r.message);
    toast("Your account has been deleted");
    router.push("/");
  };
  return (
    <>
      <Button look="paper" className="text-sunset-deep!" onClick={() => setOpen(true)}>
        <Trash2 size={18} strokeWidth={2.3} aria-hidden /> Delete my account
      </Button>
      <Dialog open={open} onClose={close} title="Delete your account?">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void go();
          }}
        >
          <p>
            This deletes {held ? `${held}, ` : ""}your preferences, the record of what you agreed to and your sign-in.
            It goes from your account and from this browser{here ? `, along with ${here}` : ""}.
          </p>
          <p className="mt-3">We can&rsquo;t bring any of it back, so download a copy first if you might want it.</p>
          {byPassword ? (
            <div className="mt-5">
              <input type="email" autoComplete="username" value={user.email} readOnly hidden />
              <PasswordField
                label="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
          ) : (
            <p className="mt-3">Google will open a window and ask you to confirm that it&rsquo;s you.</p>
          )}
          <div className="mt-5 empty:hidden">
            <Fault>{fault}</Fault>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="submit" disabled={busy} className="bg-sunset-deep! text-paper! [--edge:#7a230a]">
              {busy ? "Deleting..." : "Delete it for good"}
            </Button>
            <Button look="paper" disabled={busy} onClick={close}>
              Keep my account
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
