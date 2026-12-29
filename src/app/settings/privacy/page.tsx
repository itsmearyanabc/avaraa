import type { Metadata } from "next";
import { PrivacyControls } from "@/components/settings/privacy";

export const metadata: Metadata = { title: "Privacy settings" };

export default function PrivacySettingsPage() {
  return <PrivacyControls />;
}
