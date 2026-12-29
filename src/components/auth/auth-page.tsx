import { FlightPath } from "@/components/brand/flight";
import { Print } from "@/components/brand/print";
import { PassportStamp } from "@/components/brand/stamp";
import { UrlState } from "@/hooks/use-url-state";
import { AuthForm } from "./auth-form";

/** Form on the left, a corkboard of trips on the right. The board is decoration, so phones skip it. */
export function AuthPage({
  mode,
  title,
  lead,
  photos,
}: {
  mode: "in" | "up";
  title: string;
  lead: string;
  photos: [string, string, string];
}) {
  return (
    <div className="grain relative overflow-x-clip bg-ivory">
      <div className="wrap grid items-center gap-x-20 pt-14 pb-24 lg:min-h-[46rem] lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:pt-16 lg:pb-32">
        <div className="max-lg:mx-auto max-lg:w-full max-lg:max-w-md">
          <h1 className="h-xl text-teal">{title}</h1>
          <p className="mt-3 mb-8 text-lg">{lead}</p>
          <UrlState>
            <AuthForm mode={mode} />
          </UrlState>
        </div>
        <div aria-hidden className="relative hidden h-[38rem] lg:block">
          <div className="absolute top-4 left-[3%] w-[44%]">
            <Print id={photos[0]} alt="" ratio="4/5" tilt={-5} tape="lime" sizes="320px" />
          </div>
          <div className="absolute top-0 right-0 w-[50%]">
            <Print id={photos[1]} alt="" ratio="4/3" tilt={4} tape="sunset" sizes="340px" />
          </div>
          <div className="absolute right-[4%] bottom-4 w-[57%]">
            <Print id={photos[2]} alt="" ratio="4/3" tilt={-2.5} tape="sun" sizes="380px" />
          </div>
          <PassportStamp
            top="LIFE HAPPENS"
            bottom="OUTSIDE"
            sub="AVARA"
            colour="#b93a14"
            className="absolute bottom-0 left-[6%] w-40"
          />
          <FlightPath
            d="M10 210 C80 90 180 250 250 150 S420 40 560 96"
            box={[570, 260]}
            plane={74}
            dur={3.4}
            className="absolute -bottom-2 left-0 w-full"
          />
        </div>
      </div>
    </div>
  );
}
