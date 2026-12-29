/**
 * Re-creates the social preview image from the homepage hero.
 * Start the site first (npm run build && npm start), then: node tools/share-card.mjs [http://localhost:3000]
 */
import { chromium } from "@playwright/test";

const site = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch();
// Drawn at the hero's natural width, then stored at 2x the 1200x630 that social networks show.
const page = await browser.newPage({ viewport: { width: 1440, height: 756 }, deviceScaleFactor: 2400 / 1440 });

await page.goto(site);
await page.waitForTimeout(5500); // Let the plane land and the underline finish drawing.
await page.evaluate(() => {
  const hero = document.querySelector("[aria-labelledby=hero-title]");
  const title = hero.querySelector("h1");
  const column = title.parentElement;
  /** The positioned wrapper around a piece of artwork. */
  const piece = (name) => {
    let node = [...hero.querySelectorAll("img")].find((img) => (img.currentSrc || img.src).includes(name));
    while (getComputedStyle(node).position !== "absolute") node = node.parentElement;
    return node;
  };

  // A poster has no menu and no form.
  const logo = document.querySelector("body > header a[href='/']");
  for (const control of document.querySelectorAll("body > header a, body > header button"))
    if (control !== logo) control.style.visibility = "hidden";
  for (const extra of [...column.children].slice(1)) extra.style.display = "none";

  column.style.minHeight = "556px";
  Object.assign(title.style, { fontSize: "142px", marginTop: "14px" });
  Object.assign(piece("hills").style, { left: "-8%", width: "1240px", bottom: "110px" });
  Object.assign(piece("ambassador").style, { right: "-3.2rem", bottom: "-2.6rem" });
  piece("palm").style.display = "none";
});
await page.waitForTimeout(500);
await page.screenshot({ path: "src/app/opengraph-image.jpg", type: "jpeg", quality: 82 });
await browser.close();
console.log("Saved src/app/opengraph-image.jpg");
