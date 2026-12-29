/**
 * Builds the site as plain files in out/, for a host without a server such as GitHub Pages.
 *
 *   npm run build:static
 *
 * Set NEXT_PUBLIC_BASE_PATH (such as "/avaraa") when the site lives in a folder, and NEXT_PUBLIC_SITE_URL to its address.
 */
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, ".."),
  from = path.join(root, "public"),
  to = path.join(from, "img");
/** Keep these in step with `images` in next.config.ts. */
const WIDTHS = [96, 192, 384, 640, 828, 1200, 1600];

const jobs = [];
for (const folder of ["brand", "cutouts", "illustrations", "photographs"]) {
  await mkdir(path.join(to, folder), { recursive: true });
  for (const file of await readdir(path.join(from, folder))) {
    const source = path.join(from, folder, file);
    for (const width of WIDTHS) {
      const target = path.join(to, folder, `${path.parse(file).name}-${width}.webp`);
      if (!existsSync(target) || statSync(target).mtimeMs < statSync(source).mtimeMs)
        jobs.push([source, target, width, folder === "photographs"]);
    }
  }
}

sharp.concurrency(1);
let next = 0;
const work = async () => {
  while (next < jobs.length) {
    const [source, target, width, photo] = jobs[next++];
    await sharp(source)
      .resize({ width, withoutEnlargement: true })
      .webp(photo ? { quality: 72 } : { quality: 82, alphaQuality: 90 })
      .toFile(target);
  }
};
await Promise.all(Array.from({ length: availableParallelism() }, work));
console.log(`${jobs.length} picture sizes made`);

const { status } = spawnSync("npx", ["next", "build"], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, NEXT_PUBLIC_STATIC: "1" },
});
process.exit(status ?? 1);
