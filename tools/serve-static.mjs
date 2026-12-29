/**
 * Serves out/ the way GitHub Pages does, to try a static build before publishing it.
 *
 *   npm run start:static -- --port 3400
 *
 * Use the same NEXT_PUBLIC_BASE_PATH as the build.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const flag = process.argv.indexOf("--port"),
  port = Number(flag > 0 ? process.argv[flag + 1] : 3400);
const root = path.resolve(import.meta.dirname, "../out"),
  base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
};
const isFile = (p) => existsSync(p) && statSync(p).isFile();

createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  let file = null;
  if (pathname === base || pathname.startsWith(`${base}/`)) {
    const wanted = path.join(root, decodeURIComponent(pathname.slice(base.length)));
    // Never leave the folder being served.
    if (wanted === root || wanted.startsWith(root + path.sep))
      file = [wanted, `${wanted}.html`, path.join(wanted, "index.html")].find(isFile) ?? null;
  }
  const found = file ?? path.join(root, "404.html");
  response.writeHead(file ? 200 : 404, {
    "content-type": TYPES[path.extname(found)] ?? "application/octet-stream",
    "cache-control": "max-age=600",
  });
  if (request.method === "HEAD") response.end();
  else createReadStream(found).pipe(response);
}).listen(port, () => console.log(`Serving out/ at http://localhost:${port}${base}/`));
