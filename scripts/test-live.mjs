// Opens each live example of the built docs in Chrome: loads the page, moves to
// another one and edits the data, and checks that no tag is ever repeated.
//
//   pnpm --filter docs build && pnpm test:live
import { existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../apps/docs/dist", import.meta.url));
const TYPES = {
	".html": "text/html",
	".js": "text/javascript",
	".mjs": "text/javascript",
	".css": "text/css",
	".json": "application/json",
	".svg": "image/svg+xml",
	".xml": "application/xml",
};
const server = createServer(async (request, response) => {
	const path = join(root, decodeURIComponent(new URL(request.url, "http://localhost").pathname));
	const file = existsSync(path) && (await stat(path)).isDirectory() ? join(path, "index.html") : path;
	if (!file.startsWith(root) || !existsSync(file)) return response.writeHead(404).end();
	response
		.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" })
		.end(await readFile(file));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" });

const read = (page) =>
	page.evaluate(() => {
		const all = (selector) => [...document.querySelectorAll(selector)].filter((node) => !node.closest("svg"));
		const one = {
			title: "title",
			description: 'meta[name="description"]',
			robots: 'meta[name="robots"]',
			canonical: 'link[rel="canonical"]',
			heading: 'meta[property="og:title"]',
		};
		const found = Object.fromEntries(Object.entries(one).map(([key, selector]) => [key, all(selector)]));
		return {
			repeated: Object.entries(found)
				.filter(([, nodes]) => nodes.length > 1)
				.map(([key]) => key),
			title: document.title,
			description: found.description[0]?.content,
			robots: found.robots[0]?.content,
			canonical: found.canonical[0]?.href,
			schema: all('script[type="application/ld+json"]').length,
		};
	});

async function test(name, live) {
	// Nuxt SEO adds the site's own graph to every page, and a canonical where there is none.
	const extra = name === "nuxt" ? 1 : 0;
	const problems = [];
	const expect = (what, ok, got) => ok || problems.push(`${what}: ${JSON.stringify(got)}`);
	const page = await browser.newPage();
	page.on("pageerror", (error) => problems.push(`error in the page: ${error.message.slice(0, 200)}`));
	page.on(
		"console",
		(message) =>
			message.type() === "error" &&
			!/404/.test(message.text()) &&
			problems.push(`console: ${message.text().slice(0, 200)}`),
	);
	await page.goto(`${origin}/live/${name}/blog/hello/`, { waitUntil: "networkidle" });
	let head = await read(page);
	expect(
		"first load",
		head.title === "Hello, world · Acme" &&
			!head.repeated.length &&
			head.canonical?.startsWith("https://acme.com/blog/hello"),
		head,
	);
	if (live) {
		const edit = (detail) =>
			page.evaluate(
				(value) => window.dispatchEvent(new CustomEvent("example:edit", { detail: { slug: "hello", ...value } })),
				detail,
			);
		await edit({ title: "Edited", excerpt: "New text", draft: false });
		await page.waitForTimeout(300);
		head = await read(page);
		expect(
			"after editing",
			head.title === "Edited · Acme" && head.description === "New text" && !head.repeated.length,
			head,
		);
		await edit({ title: "Edited", excerpt: "New text", draft: true });
		await page.waitForTimeout(300);
		head = await read(page);
		expect("as a draft", head.robots === "noindex" && (extra || !head.canonical) && !head.repeated.length, head);
	}
	await page.click("nav a >> text=Chair >> nth=0");
	await page.waitForTimeout(500);
	head = await read(page);
	expect(
		"after moving to another page",
		head.title === "The chair · Acme" && !head.robots && head.schema === 1 + extra && !head.repeated.length,
		head,
	);
	await page.click("nav a >> text=About");
	await page.waitForTimeout(500);
	head = await read(page);
	expect(
		"leaving the product page",
		head.title === "About · Acme" && head.schema === extra && !head.repeated.length,
		head,
	);
	await page.close();
	return problems;
}
let failed = false;
await Promise.all(
	Object.entries({
		next: false,
		nuxt: true,
		tanstack: true,
		"react-router": true,
		svelte: true,
		astro: false,
		angular: true,
		vue: true,
	}).map(async ([name, live]) => {
		const problems = await test(name, live).catch((error) => [error.message.slice(0, 300)]);
		failed ||= problems.length > 0;
		console.log(`${problems.length ? "✗" : "✓"} ${name}${problems.map((problem) => `\n    ${problem}`).join("")}`);
	}),
);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
