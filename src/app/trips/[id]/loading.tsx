import { MapLoader } from "@/components/planner/folded-map";

export default function Loading() {
  return (
    <div className="grid min-h-[36rem] place-items-center bg-ivory px-6 py-20">
      <MapLoader status="On the way..." />
    </div>
  );
}
