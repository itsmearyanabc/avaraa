import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignUpPage() {
  return (
    <AuthPage
      mode="up"
      title="Come along"
      lead="You can plan without an account. This just puts your name on the bag."
      photos={["gokarna", "mode-solo", "goa"]}
    />
  );
}
