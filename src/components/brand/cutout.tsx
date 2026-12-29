import Image from "next/image";
import dims from "@/data/cutouts.generated.json";
import { cx } from "@/lib/format";

/** A real photograph, cut out with scissors and a white paper border. */
export function Cutout({
  name,
  className,
  sizes = "480px",
  eager,
}: {
  name: keyof typeof dims;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  const d = dims[name];
  return (
    <Image
      src={`/cutouts/${name}.webp`}
      width={d.width}
      height={d.height}
      alt=""
      aria-hidden
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className={cx("pointer-events-none select-none", className)}
    />
  );
}
