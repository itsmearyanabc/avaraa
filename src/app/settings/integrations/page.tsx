import type { Metadata } from "next";
import { Integrations } from "@/components/settings/integrations";

export const metadata: Metadata = { title: "Connected accounts" };

export default function IntegrationsPage() {
  return <Integrations />;
}
