import { test, expect } from "@playwright/test";

async function openFixture(page, install = true) {
  await page.goto("/tests/fork.html");
  await page.waitForFunction(() => window.panel?.home);
  if (install) await page.evaluate(async () => {
    const { registerBrandIcons } = await import("/tests/custom-brand-fixture.js");
    registerBrandIcons();
  });
}

for (const width of [320, 390, 1280]) {
  test(`Custom Brand Icons search, preview and saved selection work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await openFixture(page);
    await page.evaluate(() => {
      const panel = window.panel;
      panel.userConfig = { ...panel.userConfig, home: { ...panel.userConfig.home, quick: [{ label: "Synthetic shortcut", icon: "mdi:home" }] } };
      panel.applyConfig();
      panel.route = { path: "/-/settings", prefix: "" };
      panel.stab = "acties";
    });
    const field = page.locator(".quick .icin").first();
    await field.getByRole("button", { name: "Icoon kiezen" }).click();
    await page.locator(".ipick").getByRole("button", { name: "CBI", exact: true }).click();
    const input = page.locator('.ipick input[type="search"]');
    await input.fill("phu:hue-go");
    const choice = page.locator('.ipgrid button[title="phu:hue-go"]');
    await expect(choice).toHaveCount(1);
    await expect(choice.locator("ha-icon svg path")).toHaveAttribute("d", "M4 4h16v16H4z");
    await expect(page.locator(".ipscroll .iphd b")).toHaveText(["Custom Brand Icons"]);
    expect(await page.locator(".ipbox").evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.locator(".ipbox").screenshot({ path: `test-results/custom-brand-icons-${width}.png` });
    await choice.click();
    await expect(page.locator(".ipick")).toHaveCount(0);
    await expect(field.locator("input")).toHaveValue("phu:hue-go");
    await page.getByRole("button", { name: "Opslaan", exact: true }).click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.quick[0].icon)).toBe("phu:hue-go");
    await field.getByRole("button", { name: "Icoon kiezen" }).click();
    await expect(page.locator('.ipgrid button.on[title="phu:hue-go"]')).toHaveCount(1);
    await input.fill("phu:hue-play");
    await expect(page.locator('.ipgrid button[title="phu:hue-play"]')).toHaveCount(1);
    await input.press("Enter");
    await expect(field.locator("input")).toHaveValue("phu:hue-play");
    await field.locator("input").fill("phu:ikea-desk-lamp");
    await field.locator("input").blur();
    await expect(field.locator('ha-icon[icon="phu:ikea-desk-lamp"] svg path')).toHaveCount(1);
  });
}

test("missing and late icon-pack registration preserve MDI and HaCasa, with retry", async ({ page }) => {
  await openFixture(page, false);
  await page.evaluate(() => window.panel.pickIcon(undefined, value => { window.chosenIcon = value; }));
  await expect(page.locator(".ipbrand")).toContainText("Iconenpakket niet beschikbaar");
  await expect(page.locator('.ipgrid button[title="mdi:home-outline"]')).toHaveCount(1);
  await expect(page.locator('.ipgrid button[title="hacasa:logo"]')).toHaveCount(1);
  await page.locator(".ipick").getByRole("button", { name: "CBI", exact: true }).click();
  await page.evaluate(async () => {
    const { registerBrandIcons } = await import("/tests/custom-brand-fixture.js");
    registerBrandIcons();
  });
  await page.getByRole("button", { name: "Opnieuw laden", exact: true }).click();
  await expect(page.locator('.ipgrid button[title="phu:hue-go"]')).toHaveCount(1);
  await page.locator('.ipick input[type="search"]').fill(" phu:lamp ");
  await expect(page.locator('.ipgrid button[title="phu:ikea-desk-lamp"]')).toHaveCount(1);
  await page.locator(".ipick").getByRole("button", { name: "MDI", exact: true }).click();
  await expect(page.locator('.ipgrid button[title^="mdi:"]').first()).toBeVisible();
  await expect(page.locator(".ipbrand")).toHaveCount(0);
});

test("catalogue failures can be retried without blocking the picker", async ({ page }) => {
  await openFixture(page);
  await page.evaluate(() => {
    window.customIcons.phu.getIconList = () => { throw new Error("Synthetic failure"); };
    window.panel.pickIcon("phu:hue-go", () => {});
  });
  await expect(page.locator(".ipbrand")).toContainText("De iconencatalogus kon niet worden geladen");
  await page.evaluate(() => { window.customIcons.phu.getIconList = async () => [{ name: "hue-go" }]; });
  await page.getByRole("button", { name: "Opnieuw laden", exact: true }).click();
  await expect(page.locator('.ipgrid button[title="phu:hue-go"]')).toHaveCount(1);
});

test("loading the catalogue does not overwrite a search typed while waiting", async ({ page }) => {
  await openFixture(page);
  await page.evaluate(() => {
    window.customIcons.phu.getIconList = () => new Promise(resolve => { window.resolveBrandList = resolve; });
    window.panel.pickIcon(undefined, value => { window.chosenIcon = value; });
  });
  const input = page.locator('.ipick input[type="search"]');
  await input.fill("phu:sonos-one");
  await page.evaluate(() => window.resolveBrandList([{ name: "hue-go" }, { name: "sonos-one" }]));
  await expect(input).toHaveValue("phu:sonos-one");
  await expect(page.locator(".ipgrid button")).toHaveCount(1);
  await input.press("Enter");
  expect(await page.evaluate(() => window.chosenIcon)).toBe("phu:sonos-one");
});

test("catalogue previews remain bounded and prefixes select the right icon set", async ({ page }) => {
  await openFixture(page);
  await page.evaluate(() => {
    window.customIcons.phu.getIconList = async () => Array.from({ length: 400 }, (_, index) => ({ name: `fixture-lamp-${String(index).padStart(3, "0")}` }));
    window.panel.pickIcon("phu:fixture-lamp-000", () => {});
  });
  await expect(page.locator(".ipbrand .ipgrid button")).toHaveCount(48);
  const input = page.locator('.ipick input[type="search"]');
  await input.fill("phu:fixture lamp");
  await expect(page.locator(".ipbrand .ipgrid button")).toHaveCount(240);
  await expect(page.locator(".ipbrand .iphd")).toContainText("400 gevonden");
  await input.fill("mdi:home-outline");
  await expect(page.locator('.ipgrid button[title="mdi:home-outline"]')).toHaveCount(1);
  await expect(page.locator(".ipbrand")).toHaveCount(0);
  await input.fill("hacasa:logo");
  await expect(page.locator('.ipgrid button[title="hacasa:logo"]')).toHaveCount(1);
});

test("a stale catalogue response cannot overwrite a newly opened picker", async ({ page }) => {
  await openFixture(page);
  await page.evaluate(() => {
    window.customIcons.phu.getIconList = () => new Promise(resolve => { window.resolveOldBrandList = resolve; });
    window.panel.pickIcon(undefined, () => {});
  });
  await page.waitForFunction(() => !!window.resolveOldBrandList);
  await page.evaluate(() => {
    window.panel.iconPick = null;
    window.customIcons.phu = { ...window.customIcons.phu, getIconList: async () => [{ name: "sonos-one" }] };
    window.panel.pickIcon("phu:sonos-one", () => {});
  });
  await expect(page.locator('.ipgrid button[title="phu:sonos-one"]')).toHaveCount(1);
  await page.evaluate(async () => {
    window.resolveOldBrandList([{ name: "hue-go" }]);
    await Promise.resolve();
    await window.panel.updateComplete;
  });
  await expect(page.locator('.ipgrid button[title="phu:sonos-one"]')).toHaveCount(1);
  await expect(page.locator('.ipgrid button[title="phu:hue-go"]')).toHaveCount(0);
});
