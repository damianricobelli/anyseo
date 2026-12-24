// Draws apps/docs/public/og.png, the image of the site's shared links. Run it after changing the text.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const docs = new URL("../apps/docs/", import.meta.url);
const font = async (name) =>
	`url(data:font/woff2;base64,${(await readFile(new URL(`node_modules/@fontsource-variable/${name}`, docs))).toString("base64")})`;
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const icon = await readFile(new URL("public/icon.svg", docs), "utf8");
await page.setContent(`<style>
@font-face { font-family: Inter; src: ${await font("inter/files/inter-latin-opsz-normal.woff2")}; font-weight: 100 900; }
body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 72px 80px; background: radial-gradient(closest-side, #2a5fea2e, transparent) 50% -420px / 1300px 900px no-repeat, radial-gradient(#dfe2ec 1.5px, transparent 1.5px) 0 0 / 28px 28px, #fcfcfe; color: #16181d; font: 600 104px/1.04 Inter; letter-spacing: -0.045em; display: flex; flex-direction: column; justify-content: space-between; }
em { font-style: normal; color: #2459e0; }
p { margin: 0; display: flex; align-items: center; gap: 18px; font-size: 44px; letter-spacing: -0.02em; } svg { width: 64px; }
</style><p>${icon}anyseo</p><div>Your routes are typed. Now your <em>SEO</em> is too.</div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: fileURLToPath(new URL("public/og.png", docs)) });
await browser.close();
