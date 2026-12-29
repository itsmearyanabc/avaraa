import type { Metadata } from "next";
import { Adrift } from "@/components/layout/adrift";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Adrift
      title="You've wandered off the map"
      action={
        <>
          <ButtonLink href="/explore">Explore places</ButtonLink>
          <ButtonLink look="paper" href="/">
            Go home
          </ButtonLink>
        </>
      }
    >
      On brand, but there&rsquo;s nothing here. The page may have moved, or the link may be missing a letter.
    </Adrift>
  );
}
