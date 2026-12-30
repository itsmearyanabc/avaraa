"use client";
import { useEffect, useRef, useState } from "react";
import { useMounted } from "@/hooks";
import { api } from "@/services";
import type { User } from "@/types";

/** Google's own mark, in its own colours, on white. Its rules for sign-in buttons ask for exactly that. */
const Mark = () => (
  <svg aria-hidden viewBox="0 0 48 48" className="size-5 shrink-0">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

/** Signs in through Google's own window. The rest of the form stays usable, because a closed window takes a while to notice. */
export function GoogleButton({
  onUser,
  onFault,
  up,
}: {
  up?: boolean;
  onUser: (u: User) => void | Promise<void>;
  onFault: (message?: string) => void;
}) {
  const [waiting, setWaiting] = useState(false),
    awake = useMounted(),
    turn = useRef(0);
  useEffect(() => {
    api.auth.prepare();
    return () => {
      turn.current = -1;
    };
  }, []);
  const go = async () => {
    const mine = ++turn.current;
    onFault(undefined);
    setWaiting(true);
    const r = await api.auth.google();
    // The button was pressed again, or the person has moved on. Only the latest try counts.
    if (turn.current !== mine) return;
    setWaiting(false);
    if (r.ok) await onUser(r.data);
    else onFault(r.message);
  };
  return (
    <div>
      <button
        type="button"
        disabled={!awake}
        onClick={() => void go()}
        className="btn btn-paper w-full border border-[#747775] bg-white! text-[#1f1f1f]!"
      >
        <Mark /> {up ? "Sign up with Google" : "Sign in with Google"}
      </button>
      {!api.auth.connected && (
        <p className="mt-2.5 text-[0.9375rem] text-ink-soft">
          Google isn&rsquo;t switched on yet. Until it is, the form below makes a demo profile on this device.
        </p>
      )}
      <p role="status" className="text-[0.9375rem] text-ink-soft">
        {waiting && (
          <span className="mt-2 block">Finish in Google&rsquo;s window. If you closed it, press the button again.</span>
        )}
      </p>
    </div>
  );
}
