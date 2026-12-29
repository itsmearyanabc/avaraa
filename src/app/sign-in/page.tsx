import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <AuthPage
      mode="in"
      title="Back already?"
      lead="Good. The weekend was starting to look empty."
      photos={["varkala", "mode-friends", "ladakh-2"]}
    />
  );
}
