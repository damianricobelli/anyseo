// Loads the site as a phone and as a desktop on a slow connection with nothing cached,
// uses it, and writes down everything that moved without being asked to.
//
//   pnpm --filter docs build && node scripts/layout-shift.mjs before
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";

const label = process.argv[2] ?? "now";
const root = fileURLToPath(new URL("../apps/docs/dist", import.meta.url));
const out = fileURLToPath(new URL(`../out/layout-shift/${label}/`, import.meta.url));
await mkdir(out, { recursive: true });
const TYPES = {
	".html": "text/html",
	".js": "text/javascript",
	".css": "text/css",
	".json": "application/json",
	".svg": "image/svg+xml",
};
const server = createServer(async (request, response) => {
	const path = join(root, decodeURIComponent(new URL(request.url, "http://localhost").pathname));
	const file = existsSync(path) && (await stat(path)).isDirectory() ? join(path, "index.html") : path;
	if (!file.startsWith(root) || !existsSync(file)) return response.writeHead(404).end();
	const type = TYPES[extname(file)];
	const body = await readFile(file);
	response
		.writeHead(200, { "content-type": type ?? "application/octet-stream", ...(type && { "content-encoding": "gzip" }) })
		.end(type ? gzipSync(body) : body);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const observe = () => {
	window.__shifts = [];
	window.__phase = "load";
	const name = (node) => {
		const path = [];
		for (let at = node?.nodeType === 1 ? node : node?.parentElement; at && path.length < 3; at = at.parentElement)
			path.unshift(
				at.localName +
					(at.id && !at.id.includes("base-ui") ? `#${at.id}` : "") +
					[...at.classList]
						.slice(0, 3)
						.map((item) => `.${item}`)
						.join(""),
			);
		return path.join(" > ");
	};
	const flash = (rect) => {
		const mark = document.createElement("div");
		mark.style.cssText = `position:fixed;pointer-events:none;z-index:9999;outline:3px solid red;left:${rect.x}px;top:${rect.y}px;width:${rect.width}px;height:${rect.height}px;transition:opacity 1s`;
		document.documentElement.append(mark);
		requestAnimationFrame(() => (mark.style.opacity = "0"));
		setTimeout(() => mark.remove(), 1000);
	};
	const box = (rect) => [rect.x, rect.y, rect.width, rect.height].map(Math.round).join(",");
	new PerformanceObserver((list) => {
		for (const entry of list.getEntries()) {
			window.__shifts.push({
				phase: window.__phase,
				t: Math.round(entry.startTime),
				value: entry.value,
				asked: entry.hadRecentInput,
				sources: entry.sources.map((source) => ({
					node: name(source.node),
					from: box(source.previousRect),
					to: box(source.currentRect),
				})),
			});
			for (const source of entry.sources) flash(source.currentRect);
		}
	}).observe({ type: "layout-shift", buffered: true });
};
const cls = (shifts) => {
	let [best, sum, start, last] = [0, 0, 0, Number.NEGATIVE_INFINITY];
	for (const { t, value } of shifts.filter((shift) => !shift.asked)) {
		if (t - last > 1000 || t - start > 5000) [sum, start] = [0, t];
		sum += value;
		last = t;
		best = Math.max(best, sum);
	}
	return best;
};
const FLOWS = {
	"/": async (page) => {
		const step = (name) => page.evaluate((value) => (window.__phase = value), name);
		const press = async (name, locator) => {
			await locator.scrollIntoViewIfNeeded();
			await page.waitForTimeout(500);
			await step(name);
			await locator.click();
			// Past the half second in which the browser calls any movement expected.
			await page.waitForTimeout(900);
		};
		// The blocks further down start working when they come close.
		await page.evaluate(async () => {
			for (let y = 0; y < document.body.scrollHeight; y += 500) {
				scrollTo(0, y);
				await new Promise((resolve) => setTimeout(resolve, 100));
			}
			scrollTo(0, 0);
		});
		await page.waitForLoadState("networkidle");
		await press("copy", page.getByRole("button", { name: "Copy the command" }).first());
		await press("framework", page.getByRole("tab", { name: "Angular" }).first());
		await press("no description", page.getByRole("switch", { name: "It has a description" }));
		await press("description", page.getByRole("switch", { name: "It has a description" }));
		for (const tab of ["Shared link", "<head>", "Sitemap", "Search"])
			await press(tab, page.getByRole("tab", { name: tab, exact: true }));
		await press("release", page.getByRole("switch", { name: "Redirect the old address" }));
		await press("noindex", page.getByRole("switch", { name: "Ship the noindex" }));
		await page.keyboard.press("Escape");
		await press("with anyseo", page.getByRole("switch", { name: "Build it with anyseo" }));
		await press("fix", page.getByRole("button", { name: "Fix" }).first());
		await page.getByRole("textbox", { name: "Excerpt" }).scrollIntoViewIfNeeded();
		await page.waitForTimeout(3000);
		for (const tab of ["Nuxt", "Next.js", "Vue"])
			await press(`lab ${tab}`, page.getByRole("tab", { name: tab }).last());
		await page.waitForTimeout(3000);
	},
};
const browser = await chromium.launch({ channel: "chrome" });
const rows = [];
let detail = "";
await Promise.all(
	["/", "/docs/v0/next/installation/", "/audit/"].flatMap((path) =>
		[
			["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
			["desktop", { viewport: { width: 1440, height: 900 } }],
		].map(async ([device, options]) => {
			const film = path === "/";
			const context = await browser.newContext({
				...options,
				...(film && { recordVideo: { dir: out, size: options.viewport } }),
			});
			const page = await context.newPage();
			await page.addInitScript(observe);
			const devtools = await context.newCDPSession(page);
			await devtools.send("Network.enable");
			await devtools.send("Network.setCacheDisabled", { cacheDisabled: true });
			await devtools.send("Network.emulateNetworkConditions", {
				offline: false,
				latency: 562.5,
				downloadThroughput: (1.6e6 * 0.9) / 8,
				uploadThroughput: (750e3 * 0.9) / 8,
			});
			await page.goto(origin + path, { waitUntil: "load", timeout: 60_000 });
			page.setDefaultTimeout(5000);
			await page.waitForLoadState("networkidle");
			await page.waitForTimeout(3000);
			const error = await FLOWS[path]?.(page).catch((problem) => problem.message.split("\n")[0]);
			const shifts = await page.evaluate(() => window.__shifts);
			const slug = `${path.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"}-${device}`;
			await context.close();
			if (film) await rename(await page.video().path(), join(out, `${slug}.webm`));
			const load = shifts.filter((shift) => shift.phase === "load");
			const after = shifts.filter((shift) => shift.phase !== "load");
			rows.push(
				`| ${slug} | ${cls(load).toFixed(4)} | ${load.length} | ${after.filter((shift) => !shift.asked).length} | ${after.filter((shift) => shift.asked).length} |${error ? ` ${error}` : ""}`,
			);
			detail += `\n## ${slug}\n${shifts.map((shift) => `- ${shift.phase} ${shift.t}ms ${shift.value.toFixed(4)}${shift.asked ? " (asked)" : ""}\n${shift.sources.map((source) => `  - \`${source.node}\` ${source.from} → ${source.to}`).join("\n")}`).join("\n")}\n`;
		}),
	),
);
await browser.close();
server.close();
const report = `| Page | CLS on load | Shifts on load | Later, unasked | Later, asked |\n| --- | --- | --- | --- | --- |\n${rows.sort().join("\n")}\n`;
await writeFile(join(out, "report.md"), `${report}${detail}`);
console.log(report);
