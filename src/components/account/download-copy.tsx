"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { takeOut } from "@/lib/take-out";

/** Everything held about someone, as a file. An account is asked for its newest copy first, which can take a moment. */
export function DownloadCopy({ look = "paper" }: { look?: "paper" | "ghost" }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      look={look}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await takeOut().finally(() => setBusy(false));
      }}
    >
      <Download size={18} strokeWidth={2.3} aria-hidden /> {busy ? "Getting it..." : "Download a copy"}
    </Button>
  );
}
