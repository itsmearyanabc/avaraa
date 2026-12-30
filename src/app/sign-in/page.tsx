import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <AuthPage
      title="Back already?"
      lead="Good. The weekend was starting to look empty."
      photos={["varkala", "mode-friends", "ladakh-2"]}
    >
      <AuthForm mode="in" />
    </AuthPage>
  );
}
