import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { SettingsNav } from "@/components/settings/settings-nav";

export const metadata: Metadata = { title: { default: "Settings", template: "%s | Avara" }, robots: { index: false } };

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHead title="Settings" tone="sand" className="[&>div]:pt-10! [&>div]:pb-12!" />
      <Sheet>
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-x-16 gap-y-9 pt-8 pb-24 lg:grid-cols-[14rem_minmax(0,44rem)] lg:pt-12 lg:pb-32">
          <SettingsNav />
          <div className="min-w-0">{children}</div>
        </div>
      </Sheet>
    </>
  );
}
