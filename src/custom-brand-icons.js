const CACHE = new WeakMap();

export function normalizeBrandIcons(entries) {
  if (!Array.isArray(entries)) throw new TypeError("Invalid icon catalogue");
  return [...new Set(entries.map(entry => typeof entry === "string" ? entry : entry?.name)
    .filter(name => typeof name === "string" && /^[a-z0-9][a-z0-9_-]*$/i.test(name)))].sort();
}

async function readCatalogue(provider, timeoutMs) {
  let timer;
  try {
    const entries = await Promise.race([
      Promise.resolve().then(() => provider.getIconList()),
      new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error("Icon catalogue timed out")), timeoutMs); }),
    ]);
    return { status: "ready", names: normalizeBrandIcons(entries) };
  } catch {
    return { status: "error", names: [] };
  } finally {
    clearTimeout(timer);
  }
}

export function loadBrandIcons(registry = globalThis, timeoutMs = 8000) {
  const provider = registry.customIcons?.phu;
  if (!provider || typeof provider.getIconList !== "function") return Promise.resolve({ status: "missing", names: [] });
  const cached = CACHE.get(provider);
  if (cached?.getter === provider.getIconList) return cached.promise;
  const promise = readCatalogue(provider, timeoutMs).then(result => {
    if (result.status !== "ready" && CACHE.get(provider)?.promise === promise) CACHE.delete(provider);
    return result;
  });
  CACHE.set(provider, { getter: provider.getIconList, promise });
  return promise;
}
