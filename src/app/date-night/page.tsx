import type { Metadata } from "next";
import { DatePlanner } from "@/components/date/date-planner";
import { UrlState } from "@/hooks/use-url-state";

export const metadata: Metadata = {
  title: "Date planner",
  description: "A mood, a budget, a city. Avara lines up an evening for two.",
};

export default function DateNightPage() {
  return (
    <UrlState>
      <DatePlanner />
    </UrlState>
  );
}
