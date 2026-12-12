import { test, expect } from "@playwright/test";
import { makeSeed } from "../../lib/seed";

test("buyer separates missing data, quotes and exact keyword matches", async ({
  page,
}) => {
  const base = {
    ...makeSeed()[0],
    make: "Ranger Boats",
    model: "620 FS",
    title: "Ranger 620 FS",
    category: "Bass",
    lat: 41.618,
    lng: -88.668,
    groupId: null,
    isSample: false,
    status: "active",
    length: 20,
    horsepower: 150,
    price: 41000,
    specs: {},
  };
  const listings = [
    base,
    { ...base, price: null },
    { ...base, price: 85001 },
    {
      ...base,
      make: "MasterCraft",
      title: "MasterCraft ProStar",
      model: "ProStar",
      category: "Ski / wake / surf",
      horsepower: 335,
    },
  ].map((l, i) => ({
    ...l,
    id: "boat" + i,
    sourceListingId: "boat" + i,
    sourceUrl: "https://example.com/boat" + i,
  }));
  await page.route("**/data-mode.json", (r) =>
    r.fulfill({ json: { snapshot: true } }),
  );
  await page.route("**/snapshot.json", (r) =>
    r.fulfill({ json: { listings } }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Buying profile · 150+ hp" }).click();
  const cards = page.locator(".boat-card");
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("$41,000");
  await page
    .getByRole("button", { name: "Verify details", exact: true })
    .click();
  await expect(cards).toContainText("request a price");
  await cards.locator(".card-title").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Dealer quote ($)").fill("42700");
  await dialog.getByRole("button", { name: "Save dated quote" }).click();
  await expect(dialog.getByRole("textbox", { name: /Notes for/ })).toHaveValue(
    /Dealer quote.*\$42,700/,
  );
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await expect(cards).toContainText("request a price");
  await page.getByRole("button", { name: "Above $85k" }).click();
  await expect(cards).toContainText("$85,001");
  await page
    .getByRole("button", { name: "MasterCraft & peers", exact: true })
    .click();
  await page.getByRole("button", { name: "Within budget" }).click();
  await page
    .getByRole("textbox", { name: "Search boats" })
    .fill('prostar "master craft" -pontoon');
  await expect(cards).toContainText("MasterCraft");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
});
