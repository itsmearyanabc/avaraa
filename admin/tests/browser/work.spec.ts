/** The jobs the team opens the panel for, from start to finish. */
import { expect, test, type Page } from "@playwright/test";

/** Opens a page from the menu, which hides behind a button on a phone. */
async function open(page: Page, name: string) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const menu = page.getByRole("button", { name: "Open the menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("navigation", { name: "Pages" }).getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
}
const board = (page: Page) => page.getByRole("region", { name: "Waiting for you" });

test("a report is taken, answered and closed, and leaves the board", async ({ page }) => {
  await page.goto("/");
  // Someone who felt unsafe is on top, even though a business check is already late.
  await expect(board(page).getByRole("link").first()).toContainText("Someone made me feel unsafe");
  await board(page)
    .getByRole("link", { name: /unsafe/ })
    .click();
  await expect(page.getByText("help them reach 112")).toBeVisible();
  await page.getByRole("button", { name: "I\u2019ll take it" }).click();
  await page.getByRole("button", { name: "I\u2019ve answered them" }).click();
  await expect(page.getByText("Settle it").first()).toBeVisible();
  await page.getByRole("button", { name: "Close it" }).click();
  const dialog = page.getByRole("dialog", { name: "Close this report?" });
  await dialog.getByLabel("What happened in the end?").fill("Done");
  await dialog.getByRole("button", { name: "Close the report" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Say a little more");
  await dialog.getByLabel("What happened in the end?").fill("Removed the homestay and called the guest back.");
  await dialog.getByRole("button", { name: "Close the report" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("region", { name: "How it ended" })).toContainText("called the guest back");
  await expect(page.getByRole("region", { name: "What the team did here" }).getByRole("listitem")).toHaveCount(3);
  await open(page, "Today");
  await expect(board(page)).not.toContainText("unsafe");
});

test("a business can only be approved once all four checks have passed", async ({ page }) => {
  await page.goto("/places");
  const varkala = page.getByRole("row", { name: /^Varkala/ });
  if (page.viewportSize()!.width > 600) await expect(varkala).toContainText("None yet");
  await open(page, "Businesses");
  await page.getByRole("link", { name: "Kadal Homestay" }).click();
  const approve = page.getByRole("button", { name: "Approve" }),
    check = (name: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name }) });
  await expect(approve).toBeDisabled();
  await check("Fire and safety paperwork").getByRole("button", { name: "Problem" }).click();
  // The note is empty, and "problem" on its own helps nobody.
  await expect(check("Fire and safety paperwork").getByRole("alert")).toHaveText("Say what the problem is.");
  await check("Fire and safety paperwork").getByLabel("Note").fill("Certificate seen, runs until 2028.");
  await check("Fire and safety paperwork").getByRole("button", { name: "Passed" }).click();
  await expect(page.getByText("1 of 4 checks still to pass")).toBeVisible();
  await expect(approve).toBeDisabled();
  await check("Address and photos match").getByLabel("Note").fill("New photos match the video call.");
  await check("Address and photos match").getByRole("button", { name: "Passed" }).click();
  await expect(page.getByText("All four checks have passed.")).toBeVisible();
  await approve.click();
  await expect(page.getByText("People can see this business.")).toBeVisible();
  // From now on the checks are part of the record.
  await expect(page.getByRole("button", { name: "Passed" })).toHaveCount(0);
  await open(page, "History");
  await expect(page.getByText("You approved Kadal Homestay")).toBeVisible();
});

test("finding someone, seeing what they keep, and pausing them", async ({ page }) => {
  await page.goto("/people");
  await expect(page.getByRole("row")).toHaveCount(26);
  await page.getByRole("button", { name: "Show more people" }).click();
  await expect(page.getByRole("row")).toHaveCount(51);
  const email = await page.getByRole("row").nth(3).getByText("@example.com").innerText();
  await page.getByLabel("Find someone").fill(email);
  await expect(page.getByRole("row")).toHaveCount(2);
  await page.getByRole("row").nth(1).getByRole("link").click();

  const closed = page.getByRole("region", { name: "Trips and saved places in full" });
  await expect(closed).toContainText("Closed, because it is theirs");
  await closed.getByRole("button", { name: "Open for one hour" }).click();
  await expect(closed.getByRole("alert")).toContainText("Say a little more");
  await closed.getByLabel("Why do you need to see them?").fill("They wrote that a trip has gone missing.");
  await closed.getByRole("button", { name: "Open for one hour" }).click();
  await expect(closed).toContainText("Open for you until");
  await expect(
    closed.getByRole("heading", { name: "Saved places" }).or(closed.getByText("kept anything yet")),
  ).toBeVisible();

  await page.getByRole("button", { name: "Pause this account" }).click();
  await page.getByRole("dialog").getByLabel("Why?").fill("Sends adverts to strangers.");
  await page.getByRole("dialog").getByRole("button", { name: "Pause the account" }).click();
  await expect(page.getByRole("region", { name: "About them" })).toContainText("Paused");
  const did = page.getByRole("region", { name: "What the team did here" });
  await expect(did).toContainText("Sends adverts to strangers.");
  await expect(did).toContainText("a trip has gone missing");
});

test("someone who said no to being counted has no visits to show", async ({ page }) => {
  await page.goto("/people");
  for (let i = 1; ; i++) {
    await page.getByRole("row").nth(i).getByRole("link").click();
    const lets = page.getByRole("region", { name: "About them" }).locator("div", { hasText: /^Lets us count visits/ });
    await expect(lets).toBeVisible();
    if ((await lets.innerText()).includes("No")) break;
    await page.getByRole("link", { name: "All people" }).click();
  }
  await expect(page.getByRole("region", { name: "When they came by" })).toContainText("agreed to being counted");
  await expect(page.getByRole("img", { name: /Came by on/ })).toHaveCount(0);
});

test("adding a colleague, changing their role and letting them go", async ({ page }) => {
  await page.goto("/people/sample-0007");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).not.toHaveText("Person");
  const name = await title.innerText();
  await page.getByLabel("Add them to the team as").selectOption("Checker");
  await page.getByRole("button", { name: "Add to the team" }).click();
  await open(page, "Team");
  const role = page.getByLabel(`Role of ${name}`);
  await expect(role).toHaveValue("checker");
  await role.selectOption("Numbers only");
  await expect(role).toHaveValue("numbers");
  await expect(role).toBeEnabled();
  // Nobody can change their own role, so an owner always remains.
  await expect(page.getByLabel("Role of You")).toHaveCount(0);
  await page.getByRole("listitem").filter({ hasText: name }).getByRole("button", { name: "Take off the team" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Take them off" }).click();
  await expect(role).toHaveCount(0);
  await open(page, "History");
  await expect(page.getByText(`You took off the team: ${name}`)).toBeVisible();
});

test("each role sees its own pages and nothing else", async ({ page }) => {
  await page.goto("/");
  const pages = async () => {
    const menu = page.getByRole("button", { name: "Open the menu" }),
      hidden = await menu.isVisible();
    if (hidden) await menu.click();
    const names = await page.getByRole("navigation", { name: "Pages" }).getByRole("link").allInnerTexts();
    if (hidden) await page.keyboard.press("Escape");
    return names.map((n) => n.split("\n")[0]);
  };
  const as = page.getByLabel("See it as");
  await as.selectOption("Support");
  expect(await pages()).toEqual(["Today", "People", "Places", "Reports", "History"]);
  await as.selectOption("Checker");
  expect(await pages()).toEqual(["Today", "Places", "Businesses", "Reports", "History"]);
  await as.selectOption("Numbers only");
  expect(await pages()).toEqual(["Today", "Places"]);
  await expect(board(page)).toHaveCount(0);
  await expect(page.getByText("Yesterday (DAU)")).toBeVisible();
  await open(page, "Places");
  await expect(page.getByRole("columnheader", { name: "Checked businesses" })).toHaveCount(0);
  await expect(page.getByText("Knock on doors")).toHaveCount(0);
});

test("a chart can be read with the keyboard, and as a table", async ({ page }) => {
  await page.goto("/");
  const chart = page.getByRole("group", { name: /^Active people, day by day/ });
  await chart.focus();
  const said = chart.getByRole("status");
  await expect(said).toHaveText(/30 Dec|so far/);
  await page.keyboard.press("ArrowLeft");
  const yesterday = await said.innerText();
  expect(yesterday).toMatch(/: \d+ people$/);
  await page.keyboard.press("Home");
  await expect(said).not.toHaveText(yesterday);
  const figure = page.getByRole("figure", { name: "Active people, day by day" });
  await figure.getByRole("button", { name: "Show as a table" }).click();
  await expect(figure.getByRole("row")).toHaveCount(31);
  await expect(figure.getByRole("row").nth(2)).toContainText(yesterday.match(/: (\d+)/)![1]);
  await page.getByRole("button", { name: "Monthly" }).click();
  await expect(page).toHaveURL(/by=month/);
  await expect(page.getByRole("figure", { name: "Active people, month by month" })).toBeVisible();
});

test("the back button, links and the keyboard behave", async ({ page }) => {
  await page.goto("/reports");
  await page.getByRole("button", { name: "Closed" }).click();
  await page.getByRole("link", { name: "A listing isn't what it said" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/show=closed/);
  await expect(page.getByRole("button", { name: "Closed" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/people/sample-0007");
  await page.keyboard.press("Shift+Tab");
  const opener = page.getByRole("button", { name: "Pause this account" });
  await opener.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(opener).toBeFocused();
});
