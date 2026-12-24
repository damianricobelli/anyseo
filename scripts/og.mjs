// Draws the images of the site's shared links (one for the site and one per framework) and its icons. Run it after changing a text.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const docs = new URL("../apps/docs/", import.meta.url);
const font = async (name) =>
	`url(data:font/woff2;base64,${(await readFile(new URL(`node_modules/@fontsource-variable/${name}`, docs))).toString("base64")})`;
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const icon = await readFile(new URL("public/icon.svg", docs), "utf8");
const style = `<style>
@font-face { font-family: Inter; src: ${await font("inter/files/inter-latin-opsz-normal.woff2")}; font-weight: 100 900; }
body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 72px 80px; background: radial-gradient(closest-side, #2a5fea2e, transparent) 50% -420px / 1300px 900px no-repeat, radial-gradient(#dfe2ec 1.5px, transparent 1.5px) 0 0 / 28px 28px, #fcfcfe; color: #16181d; font: 600 104px/1.04 Inter; letter-spacing: -0.045em; display: flex; flex-direction: column; justify-content: space-between; }
em { font-style: normal; color: #2459e0; }
p { margin: 0; display: flex; align-items: center; gap: 18px; font-size: 44px; letter-spacing: -0.02em; } p svg { width: 64px; }
</style><p>${icon}anyseo</p>`;
const out = (path) => fileURLToPath(new URL(`public/${path}`, docs));
const draw = async (path, html) => {
	await page.setContent(`${style}<div>${html}</div>`);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: out(path) });
};
await mkdir(out("og"), { recursive: true });
await draw("og.png", "Your routes are typed. Now your <em>SEO</em> is too.");
const { FRAMEWORKS } = await import("../apps/docs/src/lib/frameworks.ts");
for (const { id, name } of FRAMEWORKS) await draw(`og/${id}.png`, `Typed <em>SEO</em><br>for ${name}`);
await draw("og/core.png", "Typed <em>SEO</em><br>for any site");

// The icons for where an SVG does not work: Google and old browsers, and the home screen of a phone.
const square = async (size, radius) => {
	await page.setViewportSize({ width: size, height: size });
	await page.setContent(
		`<style>body{margin:0}svg{display:block;width:${size}px}</style>${icon.replace('rx="15"', `rx="${radius}"`)}`,
	);
	return page.screenshot({ omitBackground: true });
};
await writeFile(out("apple-touch-icon.png"), await square(180, 0));
const png = await square(48, 15);
const header = Buffer.from([0, 0, 1, 0, 1, 0, 48, 48, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
header.writeUInt32LE(png.length, 14);
await writeFile(out("favicon.ico"), Buffer.concat([header, png]));
await browser.close();
