import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { type Found, type Snapshot, toPath } from "./audit";
import { readHead } from "./html";

/** Where each framework leaves its HTML, most specific first. */
const OUTPUTS = [
	".next/server/app",
	".output/public",
	"build/client",
	"dist/client",
	"dist/browser",
	"out",
	"build",
	"dist",
];
const NOT_PAGES = /(^|\/)(404|500|200|_not-found|_global-error|__spa-fallback|index\.csr)(\/index)?\.html$/;
const decode = (text: string) =>
	text
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&(apos|#39);/g, "'");

export const isUrl = (target: string) => /^https?:\/\//.test(target);

export function findOutput(root: string): string {
	const found = OUTPUTS.find((directory) => existsSync(join(root, directory)));
	if (!found) throw new Error(`No build found in ${root}. Build the site first, or pass a folder or a URL.`);
	return join(root, found);
}

export function readSitemap(xml: string) {
	const urls: string[] = [];
	const written: Record<string, string> = {};
	const languages: Record<string, Record<string, string>> = {};
	for (const [, body = ""] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
		const loc = /<loc>\s*([^<]+?)\s*<\/loc>/.exec(body)?.[1];
		if (!loc) continue;
		const path = toPath(decode(loc));
		urls.push(path);
		written[path] = new URL(decode(loc), "https://site.invalid").pathname;
		const links = [...body.matchAll(/<xhtml:link\b([^>]*)>/g)].flatMap(([, attrs = ""]) => {
			const lang = /hreflang="([^"]+)"/.exec(attrs)?.[1];
			const href = /href="([^"]+)"/.exec(attrs)?.[1];
			return lang && href ? [[lang.toLowerCase(), decode(href)] as const] : [];
		});
		if (links.length) languages[path] = Object.fromEntries(links);
	}
	const nested = [...xml.matchAll(/<sitemap>[\s\S]*?<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) =>
		decode(match[1] as string),
	);
	return { urls, written, languages, nested };
}

/** The group for every robot. */
export function readRobots(text: string) {
	const rules = { allow: [] as string[], disallow: [] as string[] };
	let applies = false;
	let inAgents = false;
	for (const line of text.split(/\r?\n/)) {
		const match = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(line);
		if (!match) continue;
		const key = (match[1] as string).toLowerCase();
		const value = (match[2] as string).trim();
		if (key === "user-agent") {
			applies = (inAgents && applies) || value === "*";
			inAgents = true;
			continue;
		}
		inAgents = false;
		if (applies && value) rules[key as "allow" | "disallow"].push(value);
	}
	return rules;
}

export async function readFolder(directory: string): Promise<Snapshot> {
	const entries = await readdir(directory, { recursive: true, withFileTypes: true });
	const files = entries
		.filter((entry) => entry.isFile())
		.map((entry) => relative(directory, join(entry.parentPath, entry.name)).split(sep).join("/"));
	const read = (file: string) => readFile(join(directory, file), "utf8");
	const pages = await Promise.all(
		files
			.filter((file) => file.endsWith(".html") && !NOT_PAGES.test(file))
			.map(async (file): Promise<Found> => {
				const head = readHead(await read(file));
				const path = toPath(
					`/${file
						.replace(/(^|\/)index\.html$/, "")
						.replace(/\.html$/, "")
						.split("/")
						.map(encodeURIComponent)
						.join("/")}`.replace(/%25/g, "%"),
				);
				return { path, status: 200, head, ...(head.refresh && { redirect: toPath(head.refresh) }) };
			}),
	);
	const maps = (
		await Promise.all(files.filter((file) => /^[^/]*sitemap[^/]*\.xml(\.body)?$/.test(file)).map(read))
	).map(readSitemap);
	const robots = files.find((file) => /^robots\.txt(\.body)?$/.test(file));
	return {
		pages,
		partial: true,
		...(maps.length && {
			sitemap: [...new Set(maps.flatMap((map) => map.urls))],
			languages: Object.assign({}, ...maps.map((map) => map.languages)),
			written: Object.assign({}, ...maps.map((map) => map.written)),
		}),
		...(robots && { robots: readRobots(await read(robots)) }),
	};
}

export async function readSite(base: string, max = 500, also: readonly string[] = []): Promise<Snapshot> {
	const { origin } = new URL(base);
	const load = async (path: string) => {
		const response = await fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
		return { response, body: await response.text() };
	};
	let first: Awaited<ReturnType<typeof load>>;
	try {
		first = await load("/robots.txt");
	} catch (error) {
		throw new Error(`${origin} does not answer: ${(error as Error).cause ?? (error as Error).message}`);
	}
	const robots = first.response.ok && !/<html/i.test(first.body) ? readRobots(first.body) : undefined;
	const declared = [...(robots ? first.body.matchAll(/^\s*sitemap\s*:\s*(\S+)/gim) : [])].map((match) =>
		toPath(match[1] as string),
	);

	const written: Record<string, string> = {};
	const sitemap = new Set<string>();
	const languages: Record<string, Record<string, string>> = {};
	// Astro and some plugins publish the index under the second name.
	const maps = declared.length ? [...new Set(declared)] : ["/sitemap.xml", "/sitemap-index.xml"];
	let found = false;
	for (const path of maps) {
		let { response, body } = await load(path);
		const to = response.headers.get("location");
		if (to && response.status >= 300) ({ response, body } = await load(toPath(to)));
		if (!response.ok || !/<(urlset|sitemapindex)/.test(body)) continue;
		found = true;
		const map = readSitemap(body);
		for (const url of map.urls) sitemap.add(url);
		Object.assign(languages, map.languages);
		Object.assign(written, map.written);
		for (const nested of map.nested.map(toPath)) if (!maps.includes(nested)) maps.push(nested);
	}

	// Each page is asked for as the site writes it: some servers only answer with, or without, the final slash.
	const address: Record<string, string> = { ...written };
	for (const href of also) address[toPath(href)] = href;
	const seen = new Set<string>(["/", ...sitemap, ...also.map(toPath)]);
	const queue = [...seen];
	const pages: Found[] = [];
	const visit = async (path: string) => {
		const { response, body } = await load(address[path] ?? path);
		const to = response.headers.get("location");
		if (response.status >= 300 && response.status < 400 && to) {
			const target = new URL(to, new URL(path, origin));
			// A slash added or removed is the same page to us.
			const next = target.origin === origin ? toPath(target.href) : target.href;
			if (next !== path) {
				pages.push({ path, status: response.status, redirect: next });
				// To compare two sites, where a page went matters as much as that it moved.
				if (also.length && next.startsWith("/") && !seen.has(next)) {
					seen.add(next);
					address[next] ??= target.pathname + target.search;
					queue.push(next);
				}
			} else pages.push(await follow(path, target));
			return;
		}
		pages.push(page(path, response, body));
	};
	const follow = async (path: string, target: URL) => {
		const response = await fetch(target, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
		return page(path, response, await response.text());
	};
	const page = (path: string, response: Response, body: string): Found => {
		if (!/html/.test(response.headers.get("content-type") ?? "")) return { path, status: response.status };
		const head = readHead(body);
		for (const href of head.links) {
			if (!URL.canParse(href, new URL(path, origin))) continue;
			const url = new URL(href, new URL(path, origin));
			const next = clean(url);
			if (url.origin !== origin || seen.has(next) || seen.size >= max || /\.\w{2,5}$/.test(url.pathname)) continue;
			seen.add(next);
			address[next] ??= url.pathname;
			queue.push(next);
		}
		const header = response.headers.get("x-robots-tag");
		return {
			path,
			status: response.status,
			head,
			...(head.refresh && { redirect: toPath(head.refresh) }),
			...(header && { header: header.toLowerCase() }),
		};
	};
	// Links keep their query out: only the canonical decides which queries are pages.
	const clean = (url: URL) => toPath(url.pathname);
	while (queue.length) await Promise.all(queue.splice(0, 8).map(visit));
	return {
		pages,
		partial: false,
		...(found && { sitemap: [...sitemap], languages, written }),
		...(robots && { robots }),
	};
}
