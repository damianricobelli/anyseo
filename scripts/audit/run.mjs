// Builds the same site in each framework, the way its own docs say, with the same
// six mistakes. Then serves it and asks `anyseo check` which ones went live.
//
//   pnpm audit:frameworks            all of them
//   pnpm audit:frameworks astro vue  only these; the rest keep their last result
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { check } from "../../packages/cli/dist/index.js";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = here("../../apps/docs/src/data/audit.json");

const SITES = {
	next: { name: "Next.js", tools: ["next"], sitemap: "app/sitemap.ts, written by hand" },
	nuxt: { name: "Nuxt", tools: ["nuxt", "@nuxtjs/seo"], sitemap: "Nuxt SEO, plus a source for the blog" },
	tanstack: { name: "TanStack Start", tools: ["@tanstack/react-start"], sitemap: "Start's own option" },
	"react-router": { name: "React Router", tools: ["react-router"], sitemap: "A resource route, written by hand" },
	svelte: { name: "SvelteKit", tools: ["@sveltejs/kit"], sitemap: "An endpoint, written by hand" },
	astro: { name: "Astro", tools: ["astro", "@astrojs/sitemap"], sitemap: "@astrojs/sitemap" },
	angular: { name: "Angular", tools: ["@angular/core"], sitemap: "A static file, written by hand" },
	vue: { name: "Vue", tools: ["vue", "vue-router", "@unhead/vue"], sitemap: "A static file, written by hand" },
};

/** Each mistake, and the issue that proves it went live. */
const MISTAKES = {
	"no-metadata": (issues) =>
		issues.some(({ path, rule }) => path === "/about" && (rule === "missing-title" || rule === "missing-description")),
	"draft-in-sitemap": (issues) =>
		issues.some(({ path, rule }) => path === "/blog/secret" && rule === "noindex-in-sitemap"),
	"forgotten-page": (issues) => issues.some(({ path, rule }) => path === "/chair" && rule === "missing-from-sitemap"),
	"one-way-translation": (issues) => issues.some(({ path, rule }) => path === "/en/guide" && rule === "not-reciprocal"),
	"incomplete-product": (issues) =>
		issues.some(({ path, rule }) => path === "/chair" && rule === "invalid-structured-data"),
	"redirect-in-sitemap": (issues) => issues.some(({ path, rule }) => path === "/old" && rule === "redirect-in-sitemap"),
};

function run(command, args, cwd, env = {}) {
	return new Promise((resolve) => {
		const child = spawn(command, args, {
			cwd,
			env: { ...process.env, CI: "1", NO_COLOR: "1", ...env },
			stdio: ["ignore", "pipe", "pipe"],
		});
		let log = "";
		for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => (log += data));
		const timer = setTimeout(() => child.kill("SIGTERM"), 120_000);
		child.on("close", (code) => {
			clearTimeout(timer);
			resolve({ code, log });
		});
	});
}

/** What Google sees of a page drawn in the browser: its HTML after running the JavaScript. */
async function render(target, port) {
	const browser = await chromium.launch({ channel: "chrome" });
	const server = createServer(async (request, response) => {
		const url = new URL(request.url, target);
		if (/\.\w+$/.test(url.pathname)) {
			const file = await fetch(url);
			return response
				.writeHead(file.status, { "content-type": file.headers.get("content-type") ?? "" })
				.end(await file.text());
		}
		const page = await browser.newPage();
		await page.goto(url.href, { waitUntil: "networkidle" });
		const { pathname } = new URL(page.url());
		const html = await page.content();
		await page.close();
		if (pathname !== url.pathname) return response.writeHead(301, { location: pathname }).end();
		response.writeHead(200, { "content-type": "text/html" }).end(html);
	});
	await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
	return async () => {
		server.close();
		await browser.close();
	};
}

/** For what builds to a plain folder. */
function serveFolder(root, port) {
	const server = createServer(async (request, response) => {
		const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
		const found = [join(root, path), join(root, path, "index.html")];
		for (const file of found) {
			if (!file.startsWith(root) || !existsSync(file) || !(await stat(file)).isFile()) continue;
			const type = file.endsWith(".html")
				? "text/html"
				: file.endsWith(".xml")
					? "application/xml"
					: "application/octet-stream";
			return response.writeHead(200, { "content-type": type }).end(await readFile(file));
		}
		response.writeHead(404, { "content-type": "text/html" }).end("Not found");
	});
	return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(() => server.close())));
}

async function serve(site, cwd, port) {
	if (site === "angular") return serveFolder(join(cwd, "dist/browser"), port);
	if (site === "astro") return serveFolder(join(cwd, "dist"), port);
	if (site === "nuxt-prerendered") return serveFolder(join(cwd, ".output/public"), port);
	const child = spawn("pnpm", ["run", "serve"], {
		cwd,
		env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", NODE_ENV: "production" },
		stdio: "ignore",
		detached: true,
	});
	const stop = () => {
		try {
			process.kill(-child.pid, "SIGKILL");
		} catch {}
	};
	process.once("exit", stop);
	for (let tries = 0; tries < 100; tries++) {
		const up = await fetch(`http://127.0.0.1:${port}/`).then(
			(response) => response.ok,
			() => false,
		);
		if (up) return stop;
		await new Promise((resolve) => setTimeout(resolve, 200));
	}
	stop();
	throw new Error(`${site} did not start on port ${port}`);
}

const live = (report) =>
	Object.fromEntries(Object.entries(MISTAKES).map(([name, test]) => [name, test(report.issues)]));

async function audit(site, port) {
	const cwd = here(`./sites/${site}`);
	const { code, log } = await run("pnpm", ["run", "build"], cwd);
	if (code !== 0) throw new Error(`${site} did not build:\n${log.slice(-1500)}`);
	const stop = await serve(site, cwd, port);
	const closeBrowser = site === "vue" ? await render(`http://127.0.0.1:${port}`, port + 100) : undefined;
	try {
		const report = await check({ root: cwd, target: `http://127.0.0.1:${closeBrowser ? port + 100 : port}` });
		// Nuxt SEO reads each page's robots tag when it prerenders, so that mode gets its own result.
		let prerendered;
		if (site === "nuxt") {
			stop();
			const built = await run("pnpm", ["run", "prerender"], cwd);
			if (built.code !== 0) throw new Error(`nuxt did not prerender:\n${built.log.slice(-1500)}`);
			const close = await serve("nuxt-prerendered", cwd, port + 200);
			prerendered = live(await check({ root: cwd, target: `http://127.0.0.1:${port + 200}` }));
			close();
		}
		// What the build said about our pages, so a warning counts in its favour.
		const paths = /\/(about|chair|old|en\/guide|es\/guide|blog\/secret)\b/;
		const said = log
			.split("\n")
			.filter((line) => /warn|error|✖|⚠/i.test(line) && paths.test(line))
			.map((line) => line.trim().slice(0, 200));
		const require = createRequire(join(cwd, "package.json"));
		const versions = Object.fromEntries(
			await Promise.all(
				SITES[site].tools.map(async (tool) => {
					const manifest = require.resolve
						.paths(tool)
						.map((base) => join(base, tool, "package.json"))
						.find(existsSync);
					return [tool, JSON.parse(await readFile(manifest, "utf8")).version];
				}),
			),
		);
		return {
			id: site,
			...SITES[site],
			versions,
			errors: report.errors,
			live: live(report),
			...(prerendered && { prerendered }),
			said,
			issues: report.issues.map(({ code: rule, severity, path }) => ({ code: rule, severity, path })),
			...(site === "vue" && { rendered: "browser" }),
		};
	} finally {
		await closeBrowser?.();
		stop();
	}
}

const wanted = process.argv.slice(2);
const names = Object.keys(SITES).filter((name) => !wanted.length || wanted.includes(name));
const last = existsSync(OUT) ? JSON.parse(await readFile(OUT, "utf8")).results : [];
const results = new Map(last.map((result) => [result.id, result]));
const queue = names.map((name, index) => [name, 4710 + index]);
let failed = false;
await Promise.all(
	Array.from({ length: 3 }, async () => {
		for (let next = queue.shift(); next; next = queue.shift()) {
			const [name, port] = next;
			try {
				const result = await audit(name, port);
				results.set(name, result);
				console.log(
					`${name.padEnd(13)} ${
						Object.entries(result.live)
							.filter(([, live]) => live)
							.map(([mistake]) => mistake)
							.join(", ") || "nothing went live"
					}`,
				);
				for (const line of result.said) console.log(`${"".padEnd(13)} build said: ${line}`);
			} catch (error) {
				failed = true;
				console.error(error.message);
			}
		}
	}),
);
await writeFile(
	OUT,
	`${JSON.stringify({ date: new Date().toISOString().slice(0, 10), mistakes: Object.keys(MISTAKES), results: Object.keys(SITES).flatMap((name) => results.get(name) ?? []) }, null, "\t")}\n`,
);
process.exit(failed ? 1 : 0);
