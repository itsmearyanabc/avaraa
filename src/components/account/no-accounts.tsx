import { ButtonLink } from "@/components/ui/button";
import { DemoTag } from "@/components/ui/feedback";

/** Stands in for screens that need real accounts, in a build without them. */
export const NoAccounts = ({ children }: { children: string }) => (
  <div>
    <DemoTag>Accounts aren&rsquo;t connected in this build.</DemoTag>
    <p className="mt-3">{children}</p>
    <ButtonLink look="paper" href="/my-trips" className="mt-6">
      See your trips
    </ButtonLink>
  </div>
);
