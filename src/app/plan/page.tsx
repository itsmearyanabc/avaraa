import type { Metadata } from "next";
import { PlannerView } from "@/components/planner/planner-view";
import { UrlState } from "@/hooks/use-url-state";

export const metadata: Metadata = {
  title: "Plan a trip",
  description:
    "Describe the trip you want in one sentence. Avara drafts the days, the route and the budget, and you change anything you like.",
};

export default function PlanPage() {
  return (
    <UrlState>
      <PlannerView />
    </UrlState>
  );
}
