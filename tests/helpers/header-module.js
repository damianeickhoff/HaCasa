import { build } from "esbuild";

const bundled = await build({
  stdin: { contents: 'export { headerReadings } from "./src/header-sensors.js"; export { setLang } from "./src/i18n.js";', resolveDir: new URL("../../", import.meta.url).pathname },
  bundle: true, write: false, format: "esm", platform: "node",
  plugins: [{ name: "test-languages", setup(builder) {
    builder.onResolve({ filter: /^hcn:langs$/ }, () => ({ path: "languages", namespace: "test" }));
    builder.onLoad({ filter: /.*/, namespace: "test" }, () => ({ contents: 'export default { en: { meta: { name: "English", locale: "en-US" }, default: {} } };' }));
  } }],
});

export const { headerReadings, setLang } = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
