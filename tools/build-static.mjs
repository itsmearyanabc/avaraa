/**
 * Builds the site as plain files in out/, for a host without a server such as Firebase Hosting or GitHub Pages.
 *
 *   npm run build:static -- --site https://example.com/folder
 *
 * Without --site it uses NEXT_PUBLIC_SITE_URL for the address and NEXT_PUBLIC_BASE_PATH for the folder, such as "/avaraa".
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

const flag = process.argv.indexOf("--site"),
  site = flag > 0 ? new URL(process.argv[flag + 1]) : null;
if (site && process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1") {
  console.error("NEXT_PUBLIC_FIREBASE_EMULATOR=1 makes accounts that only work on this computer. Unset it to publish.");
  process.exit(1);
}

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
  env: {
    ...process.env,
    NEXT_PUBLIC_STATIC: "1",
    ...(site && {
      NEXT_PUBLIC_SITE_URL: site.href.replace(/\/$/, ""),
      NEXT_PUBLIC_BASE_PATH: site.pathname.replace(/\/$/, ""),
    }),
  },
});
process.exit(status ?? 1);
