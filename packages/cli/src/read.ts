import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { gunzipSync } from "node:zlib";
import { type Found, hostOf, isPage, type Snapshot, toPath } from "./audit";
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

/** For servers that send each visitor to the same site under another address: with www, or over https. */
const bare = (host: string) => host.replace(/^www\./, "");
const count = (list: readonly string[], one: string) => list.filter((other) => other === one).length;
/** Files that are never a page. The rest, like /about.html or /v1.10, may be one. */
const ASSET =
	/\.(avif|bmp|css|csv|docx?|eot|gif|gz|ico|jpe?g|js|json|map|md|mjs|mov|mp[34]|og[agv]|otf|pdf|png|pptx?|rar|rss|svg|tar|tiff?|ttf|txt|wasm|wav|webm|webmanifest|webp|woff2?|xlsx?|xml|zip)$/i;

/** Nothing to check is not the same as nothing wrong. */
export function requirePages(snapshot: Snapshot, where: string) {
	if (snapshot.pages.some(isPage) || (snapshot.partial && snapshot.sitemap?.length)) return snapshot;
	const statuses = [...new Set(snapshot.pages.map((page) => page.status || "no answer"))].join(", ");
	throw new Error(
		snapshot.partial
			? `${where} has no HTML. If the server renders the site, pass the URL of the running site.`
			: `${where} did not answer with any page${statuses ? ` (${statuses})` : ""}.`,
	);
}

/** With `origin`, a site with a domain per language only gives the pages of the one being read. */
export function readSitemap(source: string, origin?: string) {
	const xml = source.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, text: string) =>
		text.replace(/&(?!amp;)/g, "&amp;").replace(/</g, "&lt;"),
	);
	const entries = [...xml.matchAll(/<url(?:\s[^>]*)?>([\s\S]*?)<\/url>/g)].flatMap(([, body = ""]) => {
		const loc = /<loc(?:\s[^>]*)?>\s*([^<]+?)\s*<\/loc>/.exec(body)?.[1];
		return loc ? [{ body, loc: decode(loc) }] : [];
	});
	const site = (url?: string) => bare(hostOf(url) ?? "");
	const hosts = entries.map(({ loc }) => site(loc));
	// A local copy names the public addresses: its own is the one that most pages have.
	const named = [...new Set(hosts)].sort((a, b) => count(hosts, b) - count(hosts, a));
	const own = named.includes(site(origin)) ? site(origin) : named[0];
	const urls: string[] = [];
	const written: Record<string, string> = {};
	const languages: Record<string, Record<string, string>> = {};
	for (const { body, loc } of entries) {
		if (origin && site(loc) !== own) continue;
		const path = toPath(loc);
		urls.push(path);
		if (URL.canParse(loc, "https://site.invalid")) written[path] = new URL(loc, "https://site.invalid").pathname;
		const links = [...body.matchAll(/<xhtml:link\b([^>]*)>/g)].flatMap(([, attrs = ""]) => {
			const lang = /hreflang=["']([^"']+)["']/.exec(attrs)?.[1];
			const href = /\shref=["']([^"']+)["']/.exec(attrs)?.[1];
			return lang && href ? [[lang.toLowerCase(), decode(href)] as const] : [];
		});
		if (links.length) languages[path] = Object.fromEntries(links);
	}
	const nested = [...xml.matchAll(/<sitemap(?:\s[^>]*)?>[\s\S]*?<loc(?:\s[^>]*)?>\s*([^<]+?)\s*<\/loc>/g)].map(
		(match) => decode(match[1] as string),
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
	).map((xml) => readSitemap(xml));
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

/** How far the crawl is. `total` grows while it finds new links. */
export interface Progress {
	origin: string;
	done: number;
	total: number;
	/** The page it just read. */
	path?: string;
}
/** Enough to be quick, and few enough for a small server. */
const AT_ONCE = 10;

/** `live` has the origins of the site this one replaces: a redirect to them stays inside the site. */
export async function readSite(
	base: string,
	max = 500,
	also: readonly string[] = [],
	live: readonly (string | undefined)[] = [],
	onProgress: (progress: Progress) => void = () => {},
): Promise<Snapshot> {
	if (!URL.canParse(base)) throw new Error(`${base} is not a URL.`);
	let { origin } = new URL(base);
	onProgress({ origin, done: 0, total: 0 });
	const read = async (url: URL | string) => {
		const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
		const bytes = Buffer.from(await response.arrayBuffer());
		// A sitemap.xml.gz arrives compressed.
		const body = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
		return { response, body: body.toString("utf8") };
	};
	const load = (path: string) => read(new URL(path, origin));
	for (let hop = 0; hop < 3; hop++) {
		const { response } = await load("/").catch((error: Error) => {
			throw new Error(`${origin} does not answer: ${error.cause ?? error.message}`);
		});
		const to = response.headers.get("location");
		if (response.status < 300 || response.status > 399 || !to || !URL.canParse(to, origin)) break;
		const next = new URL(to, origin);
		if (next.origin === origin) break;
		if (bare(next.hostname) !== bare(new URL(origin).hostname))
			throw new Error(`${origin} sends its visitors to ${next.origin}. Pass that address instead.`);
		origin = next.origin;
	}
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
		const answer = await load(path).catch(() => undefined);
		if (!answer) continue;
		let { response, body } = answer;
		const to = response.headers.get("location");
		if (to && response.status >= 300) ({ response, body } = await load(toPath(to)));
		if (!response.ok || !/<(urlset|sitemapindex)/.test(body)) continue;
		found = true;
		const map = readSitemap(body, origin);
		for (const url of map.urls) sitemap.add(url);
		Object.assign(languages, map.languages);
		Object.assign(written, map.written);
		for (const nested of map.nested.map(toPath)) if (!maps.includes(nested)) maps.push(nested);
	}

	// Each page is asked for as the site writes it: some servers only answer with, or without, the final slash.
	const address: Record<string, string> = { ...written };
	for (const href of also) address[toPath(href)] = href;
	const all = [...new Set<string>(["/", ...also.map(toPath), ...sitemap])];
	const limit = Math.max(max, also.length + 1);
	const seen = new Set(all);
	const queue = all.slice(0, limit);
	const skipped = all.slice(limit);
	const from: Record<string, string> = {};
	const pages: Found[] = [];
	const visit = async (path: string) => {
		try {
			await open(path);
		} catch {
			// One page that hangs says nothing about the others.
			pages.push({ path, status: 0 });
		}
		const last = pages.find((page) => page.path === path);
		if (last && from[path]) last.from = from[path];
	};
	const open = async (path: string) => {
		const { response, body } = await load(address[path] ?? path);
		const to = response.headers.get("location");
		if (response.status >= 300 && response.status < 400 && to) {
			const target = new URL(to, new URL(path, origin));
			// A slash added or removed is the same page to us.
			const next = target.origin === origin || live.includes(target.origin) ? toPath(target.href) : target.href;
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
		const { response, body } = await read(target);
		return page(path, response, body);
	};
	const page = (path: string, response: Response, body: string): Found => {
		if (!/html/.test(response.headers.get("content-type") ?? "")) return { path, status: response.status };
		const head = readHead(body);
		for (const href of head.links) {
			if (!URL.canParse(href, new URL(path, origin))) continue;
			const url = new URL(href, new URL(path, origin));
			const next = clean(url);
			if (url.origin !== origin || seen.has(next) || seen.size >= limit || ASSET.test(url.pathname)) continue;
			seen.add(next);
			from[next] = path;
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
	const active = new Set<Promise<void>>();
	let done = 0;
	while (queue.length || active.size) {
		while (queue.length && active.size < AT_ONCE) {
			const path = queue.shift() as string;
			const job = visit(path).then(() => {
				active.delete(job);
				done++;
				onProgress({ origin, done, total: done + active.size + queue.length, path });
			});
			active.add(job);
		}
		await Promise.race(active);
	}
	// They arrive in any order, and the report should not change from one run to the next.
	pages.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
	return {
		pages,
		partial: false,
		origin,
		...(skipped.length && { skipped }),
		...(found && { sitemap: [...sitemap], languages, written }),
		...(robots && { robots }),
	};
}
