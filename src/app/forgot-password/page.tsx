import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = { title: "Forgotten password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      title="It happens"
      lead="Tell us your email and we'll send you a link to choose a new password."
      photos={["varkala", "mode-friends", "ladakh-2"]}
    >
      <ForgotForm />
    </AuthPage>
  );
}
