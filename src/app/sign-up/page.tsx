import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { HAS_ACCOUNTS } from "@/lib/accounts";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignUpPage() {
  return (
    <AuthPage
      title="Come along"
      lead={
        HAS_ACCOUNTS
          ? "Save a trip on your laptop and find it on your phone. You can still plan without an account."
          : "You can plan without an account. This just puts your name on the bag."
      }
      photos={["gokarna", "mode-solo", "goa"]}
    >
      <AuthForm mode="up" />
    </AuthPage>
  );
}
