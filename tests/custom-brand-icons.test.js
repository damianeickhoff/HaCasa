import assert from "node:assert/strict";
import { test } from "node:test";
import { loadBrandIcons, normalizeBrandIcons } from "../src/custom-brand-icons.js";

test("catalogue normalization accepts upstream names, removes duplicates and rejects invalid identifiers", () => {
  assert.deepEqual(normalizeBrandIcons([{ name: "hue-go" }, "light", { name: "hue-go" }, null, { name: "phu:bad" }, { name: "https://invalid" }, { name: "<svg>" }, { name: "with space" }]), ["hue-go", "light"]);
  assert.throws(() => normalizeBrandIcons({}), TypeError);
});
test("native provider methods retain their receiver", async () => {
  const provider = { names: [{ name: "hue-go" }], getIconList() { return this.names; } };
  assert.deepEqual(await loadBrandIcons({ customIcons: { phu: provider } }), { status: "ready", names: ["hue-go"] });
});
test("concurrent requests and subsequent openings share one successful catalogue", async () => {
  let calls = 0;
  const registry = { customIcons: { phu: { async getIconList() { calls++; return [{ name: "go" }]; } } } };
  const [first, second] = await Promise.all([loadBrandIcons(registry), loadBrandIcons(registry)]);
  assert.deepEqual(first, second);
  await loadBrandIcons(registry);
  assert.equal(calls, 1);
});
test("late registration can be retried without reloading HaCasa", async () => {
  const registry = {};
  assert.equal((await loadBrandIcons(registry)).status, "missing");
  registry.customIcons = { phu: { getIconList: async () => [{ name: "go" }] } };
  assert.equal((await loadBrandIcons(registry)).status, "ready");
});
test("failed or malformed catalogues can recover on retry", async () => {
  let fail = true;
  const provider = { getIconList() { if (fail) throw new Error("Synthetic failure"); return [{ name: "go" }]; } };
  const registry = { customIcons: { phu: provider } };
  assert.equal((await loadBrandIcons(registry)).status, "error");
  fail = false;
  assert.equal((await loadBrandIcons(registry)).status, "ready");
  provider.getIconList = () => null;
  assert.equal((await loadBrandIcons(registry)).status, "error");
});
test("replacing a provider or its list function invalidates the cache", async () => {
  const registry = { customIcons: { phu: { getIconList: () => ["first"] } } };
  assert.deepEqual((await loadBrandIcons(registry)).names, ["first"]);
  registry.customIcons.phu.getIconList = () => ["second"];
  assert.deepEqual((await loadBrandIcons(registry)).names, ["second"]);
  registry.customIcons.phu = { getIconList: () => ["third"] };
  assert.deepEqual((await loadBrandIcons(registry)).names, ["third"]);
});
test("a nonresponding provider times out without caching failure", async () => {
  const registry = { customIcons: { phu: { getIconList: () => new Promise(() => {}) } } };
  assert.equal((await loadBrandIcons(registry, 5)).status, "error");
  registry.customIcons.phu.getIconList = () => ["recovered"];
  assert.deepEqual((await loadBrandIcons(registry)).names, ["recovered"]);
});
