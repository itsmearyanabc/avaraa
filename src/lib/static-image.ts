import { asset } from "./site";

/** On a static host nothing can resize pictures on request, so tools/build-static.mjs makes every size beforehand. */
export default function staticImage({ src, width }: { src: string; width: number }) {
  return asset(`/img${src.replace(/\.\w+$/, "")}-${width}.webp`);
}
