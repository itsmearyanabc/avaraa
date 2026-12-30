import { readFile } from "node:fs/promises";
import { expect, test, type Download, type Page } from "@playwright/test";
import { tripHref } from "@/lib/site";
import { useUsedBrowser } from "./fixture";
import { accessible, noSidewaysScroll, ready, stored } from "./helpers";

const dialog = (page: Page) => page.locator("dialog[open]");
/** Width and height, read from the PNG itself. */
const sizeOf = async (d: Download) => {
  const b = await readFile(await d.path());
  expect(b.subarray(1, 4).toString()).toBe("PNG");
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const save = async (page: Page) => {
  const button = dialog(page).getByRole("button", { name: "Save picture" });
  await expect(button).toBeEnabled({ timeout: 15_000 });
  const [d] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return d;
};

test("a past trip can be added, counts, and can be taken back", async ({ page }) => {
  await page.goto("/travels");
  await ready(page);
  await expect(page.getByRole("heading", { name: "Still packing" })).toBeVisible();
  await page.getByRole("button", { name: "Add a past trip" }).click();
  await dialog(page).getByRole("button", { name: "Add this trip" }).click();
  await expect(dialog(page).getByRole("alert")).toHaveCount(2);
  await dialog(page).getByLabel("Where did you go?").selectOption("hampi");
  await dialog(page).getByLabel("First day").fill("2024-02-09");
  await dialog(page).getByRole("button", { name: "Add this trip" }).click();
  await expect(page.getByRole("heading", { name: "Wanderer" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Hampi, February 2024" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Share Out the door" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "Still packing" })).toBeVisible();
  expect((await stored(page)).trips).toHaveLength(0);
});

test("a trip that isn't over can't be added as a past one", async ({ page }) => {
  await page.goto("/travels");
  await ready(page);
  await page.getByRole("button", { name: "Add a past trip" }).click();
  await dialog(page).getByLabel("Where did you go?").selectOption("goa");
  await dialog(page).getByLabel("First day").fill("2090-01-01");
  await dialog(page).getByRole("button", { name: "Add this trip" }).click();
  await expect(dialog(page).getByRole("alert")).toContainText("isn't over yet");
});

test("saying you didn't go takes the trip out of the count", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/travels");
  await ready(page);
  await expect(page.getByRole("heading", { name: "Wanderer" })).toBeVisible();
  await page.getByRole("button", { name: /^More for/ }).click();
  await page.getByText("I didn't go").click();
  await expect(page.getByRole("heading", { name: "Still packing" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "Wanderer" })).toBeVisible();
});

test("cards come out in both shapes, and nothing is sent anywhere", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => {
    if (!["GET", "HEAD"].includes(r.method()) || !/^(blob:|data:|http:\/\/localhost)/.test(r.url())) sent.push(r.url());
  });
  await useUsedBrowser(page);
  await page.goto("/travels");
  await ready(page);
  await page.getByRole("button", { name: /^Make a card for/ }).click();
  expect(await sizeOf(await save(page))).toEqual([1080, 1920]);
  await noSidewaysScroll(page);
  await accessible(page);
  await dialog(page).getByText("Post, 4:5").click();
  expect(await sizeOf(await save(page))).toEqual([1080, 1350]);
  await dialog(page).getByLabel("Choose a photo of yours").setInputFiles("public/photographs/camp.jpg");
  await expect(dialog(page).getByRole("button", { name: "Go back to ours" })).toBeVisible();
  await save(page);
  expect(sent).toEqual([]);
});

test("the picture and the controls beside it never overlap", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/travels");
  await ready(page);
  await page.getByRole("button", { name: "Share this" }).click();
  const card = dialog(page).getByRole("img", { name: /^Card/ });
  await expect(card).toBeVisible({ timeout: 15_000 });
  const a = (await card.boundingBox())!,
    b = (await dialog(page).getByText("Shape", { exact: true }).boundingBox())!;
  expect(a.y + a.height <= b.y || a.x + a.width <= b.x).toBeTruthy();
});

test("a trip added afterwards has no budget or packing list made up for it", async ({ page }) => {
  await page.goto("/travels");
  await ready(page);
  await page.getByRole("button", { name: "Add a past trip" }).click();
  await dialog(page).getByLabel("Where did you go?").selectOption("goa");
  await dialog(page).getByLabel("First day").fill("2023-01-10");
  await dialog(page).getByRole("button", { name: "Add this trip" }).click();
  await expect(page.getByRole("link", { name: "Goa, January 2023" })).toBeVisible();
  await page.goto(tripHref((await stored(page)).trips[0].id));
  await ready(page);
  await expect(page.getByRole("heading", { name: "Notes to self" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /What it comes to|Pack a little|sleep/ })).toHaveCount(0);
});
