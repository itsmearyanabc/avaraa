import { AppDownload } from "@/components/home/app-download";
import { ClosingScene } from "@/components/home/closing-scene";
import { DestinationShowcase } from "@/components/home/destination-showcase";
import { EventShowcase } from "@/components/home/event-showcase";
import { FewHours } from "@/components/home/few-hours";
import { VacationHero } from "@/components/home/hero";
import { MoodExplorer } from "@/components/home/mood-explorer";
import { TravelModes } from "@/components/home/travel-modes";
import { TrustSection } from "@/components/home/trust-section";
import { WeekendEscapes } from "@/components/home/weekend-escapes";

export default function Home() {
  return (
    <>
      <VacationHero />
      <MoodExplorer />
      <DestinationShowcase />
      <FewHours />
      <WeekendEscapes />
      <EventShowcase />
      <TravelModes />
      <TrustSection />
      <AppDownload />
      <ClosingScene />
    </>
  );
}
