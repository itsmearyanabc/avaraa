import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { EmailLink } from "@/components/auth/email-link";

export const metadata: Metadata = { title: "Your link", robots: { index: false } };

/** Where the links in account emails lead. ACCOUNTS.md says how to point Firebase at it. */
export default function EmailLinkPage() {
  return (
    <AuthPage
      title="You've got mail"
      lead="This page finishes what an email from us started."
      photos={["gokarna", "mode-solo", "goa"]}
    >
      <EmailLink />
    </AuthPage>
  );
}
