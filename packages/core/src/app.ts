import { fail } from "./dev";
import { escapeHtml } from "./html";
import { build, hasKey, isDynamic, under, withLocale } from "./path";
import type { AnyPage, App, AppOptions, Listed, Path, RobotsRule, SiteConfig, SitemapEntry } from "./types";

export const LOCALE_KEYS = ["locale", "lang"] as const;
/** What Google reads of one file: 50,000 URLs and 50 MB. */
const LIMIT = 50_000;
const BYTES = 50_000_000;
const XML = "application/xml; charset=utf-8";
const W3C = /^\d{4}(-\d\d(-\d\d(T\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d))?)?)?$/;

/** The date as a sitemap writes it. Google ignores the ones it cannot read, so a wrong one says so here. */
function iso(value: Date | string | undefined, route: string) {
	if (value === undefined || (typeof value === "string" && W3C.test(value))) return value;
	// A database often writes "2026-01-31 10:00:00+00".
	const date = value instanceof Date ? value : new Date(/^\d{4}-/.test(value) ? value : Number.NaN);
	if (Number.isNaN(date.getTime())) fail("SEO108", `The lastmod of ${route} is not a date: ${String(value)}`);
	return date.toISOString();
}

/** `/café` and `/caf%C3%A9` are the same address. */
const encoded = (path: string) =>
	path.replace(/[^\x21-\x7e]+/gu, encodeURIComponent).replace(/%[\da-f]{2}/gi, (code) => code.toUpperCase());

/** robots.txt matching: the longest rule wins, and Allow wins a tie. */
export function blockedBy(path: string, rule: Pick<RobotsRule, "allow" | "disallow">): string | undefined {
	const address = encoded(path);
	const longest = (patterns: readonly string[] = []) =>
		patterns
			.filter((pattern) => {
				const source = encoded(pattern)
					.replace(/[.+?^{}()|[\]\\]/g, "\\$&")
					.replace(/\*/g, ".*");
				return new RegExp(`^${source}`).test(address);
			})
			.sort((a, b) => b.length - a.length)[0];
	const no = longest(rule.disallow);
	return no && no.length > (longest(rule.allow)?.length ?? 0) ? no : undefined;
}

const bare = (path: string) => path.replace(/(.)\/+$/, "$1");

/** `meta` reading data that is not there is the one failure worth naming. */
function resolveListed(page: AnyPage, params: Record<string, unknown>, data: unknown, locale?: string) {
	try {
		return page.resolve({ params, data, locale });
	} catch (error) {
		if (data !== undefined) throw error;
		return fail(
			"SEO105",
			`An entry of ${page.route} has no data, so nothing says whether it is indexable. Add data, or indexed: true. (${(error as Error)?.message ?? error})`,
		);
	}
}

export function createApp(
	config: SiteConfig<string>,
	items: readonly (AnyPage | Listed)[],
	options: AppOptions<string>,
): App {
	const { allow, disallow, rules = [] } = options.robots ?? {};
	const everyone = { allow, disallow };

	async function pages(): Promise<SitemapEntry[]> {
		const groups = await Promise.all(
			items.map(async (item): Promise<SitemapEntry[]> => {
				const page = "listed" in item ? item.page : item;
				const localeKey = config.locales?.length ? hasKey(page.route, LOCALE_KEYS) : undefined;
				if (!("listed" in item) && isDynamic(page.route, localeKey ? [localeKey] : [])) {
					return fail("SEO104", `${page.route} has parameters and no .list(). Use .list(false) to leave it out.`);
				}
				if ("listed" in item && !item.entries) return [];
				const listed = "listed" in item && item.entries ? await item.entries() : [{ params: {} }];
				return (
					listed as {
						params?: Record<string, unknown>;
						data?: unknown;
						indexed?: true;
						lastmod?: Date | string;
						locale?: string;
					}[]
				).flatMap((entry) => {
					const lastmod = iso(entry.lastmod ?? page.definition.lastmod, page.route);
					const add = (params: Record<string, unknown>, asked?: string): SitemapEntry => {
						// With no `localize`, the parameter already says it.
						const locale = localeKey && !config.localize ? undefined : asked;
						const at = { path: page.path(params, locale), route: page.route, lastmod };
						if (entry.indexed) return { loc: page.url(params, locale), ...at, languages: {}, images: [] };
						const head = resolveListed(page, params, entry.data, locale);
						const images = options.images === false ? [] : head.images;
						return { loc: head.url, ...at, languages: head.languages, images, head };
					};
					if (localeKey && entry.params?.[localeKey]) return [add(entry.params)];
					const main = (config.defaultLocale ?? config.locales?.[0]) as string;
					const speaking = (params: object | undefined, locale: string) =>
						localeKey ? withLocale(page.route, { ...params }, localeKey, locale, main) : { ...params };
					if (entry.locale) return [add(speaking(entry.params, entry.locale), entry.locale)];
					// Nobody is reading here, so the language is always said: `locale()` may need a request.
					if (!localeKey && !(config.localize && config.locales?.length))
						return [add(entry.params ?? {}, config.locale && main)];
					// One entry stands for every language: the page's own `alternates` say which exist, and where.
					const first = add(speaking(entry.params, main), main);
					const others = page.definition.alternates;
					if (entry.indexed && typeof others === "function" && entry.data === undefined)
						fail(
							"SEO105",
							`The alternates of ${page.route} read its data, so indexed: true is not enough. Add data, or one entry per language.`,
						);
					const from =
						typeof others === "function"
							? others(entry.data, { params: entry.params, url: first.loc, locale: main as never, search: {} })
							: others;
					const own = localeKey ? undefined : build(page.route, entry.params);
					return (config.locales ?? []).flatMap((locale) => {
						const there = from?.[locale];
						// A path belongs to the page that has it, which may be this one.
						if (there === false || (typeof there === "string" && (localeKey || bare(there) !== own))) return [];
						return [add(speaking({ ...entry.params, ...(typeof there === "object" ? there : {}) }, locale), locale)];
					});
				});
			}),
		);
		return groups.flat();
	}

	async function entries(): Promise<SitemapEntry[]> {
		if (config.indexable === false) return [];
		const found = new Map<string, SitemapEntry>();
		for (const entry of await pages()) {
			// A page with another canonical is not the version to index, so it is not listed either.
			if (entry.head && (!entry.head.indexable || entry.head.canonical !== entry.loc)) continue;
			const rule = blockedBy(new URL(entry.loc).pathname, everyone);
			if (rule) fail("SEO103", `${entry.path} is in the sitemap and robots.txt blocks it with "${rule}".`);
			if (!found.has(entry.loc)) found.set(entry.loc, entry);
		}
		return [...found.values()];
	}

	/** Each file's URLs, already written. */
	async function files(): Promise<string[][]> {
		const parts: string[][] = [[]];
		let size = 0;
		for (const entry of await entries()) {
			const links = Object.entries(entry.languages).map(
				([lang, href]) => `<xhtml:link rel="alternate" hreflang="${escapeHtml(lang)}" href="${escapeHtml(href)}"/>`,
			);
			// Google reads up to 1,000 images of each page.
			const images = entry.images
				.slice(0, 1000)
				.map((href) => `<image:image><image:loc>${escapeHtml(href)}</image:loc></image:image>`);
			const lastmod = entry.lastmod ? `<lastmod>${escapeHtml(entry.lastmod)}</lastmod>` : "";
			// Every URL is encoded by now, so a character is a byte.
			const line = `<url><loc>${escapeHtml(entry.loc)}</loc>${lastmod}${links.join("")}${images.join("")}</url>`;
			if (parts[parts.length - 1]?.length === LIMIT || size + line.length > BYTES) {
				parts.push([]);
				size = 0;
			}
			parts[parts.length - 1]?.push(line);
			size += line.length + 1;
		}
		return parts;
	}
	const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';
	const urlset = (urls: readonly string[]) =>
		`${HEAD}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>`;

	async function find(part?: number): Promise<string | undefined> {
		const parts = await files();
		if (part !== undefined) return parts[part - 1] && urlset(parts[part - 1] as string[]);
		if (parts.length === 1) return urlset(parts[0] as string[]);
		const list = parts.map((_, n) => `<sitemap><loc>${under(config.url, `/sitemap-${n + 1}.xml`)}</loc></sitemap>`);
		return `${HEAD}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.join("\n")}\n</sitemapindex>`;
	}
	const sitemap = async (part?: number) => (await find(part)) ?? urlset([]);

	function robots(): string {
		// A preview stays crawlable on purpose: Google only sees `noindex` on pages it may fetch.
		if (config.indexable === false) return "User-agent: *\nAllow: /\n";
		const block = (rule: RobotsRule) =>
			[
				...[rule.userAgent].flat().map((agent) => `User-agent: ${agent}`),
				...(rule.allow ?? []).map((path) => `Allow: ${path}`),
				...(rule.disallow ?? []).map((path) => `Disallow: ${path}`),
			].join("\n");
		const main = { userAgent: "*", allow: allow ?? (disallow?.length ? [] : ["/" as Path]), disallow };
		return `${[main, ...rules].map(block).join("\n\n")}\n\nSitemap: ${under(config.url, "/sitemap.xml")}\n`;
	}

	return {
		pages,
		entries,
		sitemap,
		robots,
		async fetch(request) {
			const url = new URL(typeof request === "string" ? request : request.url, config.url);
			// React Router asks for a resource route's data with this suffix when it prerenders.
			const pathname = url.pathname.replace(/\.data$/, "");
			if (pathname.endsWith("/robots.txt")) {
				return new Response(robots(), { headers: { "content-type": "text/plain; charset=utf-8" } });
			}
			const match = /\/sitemap(?:-(\d+))?\.xml$/.exec(pathname);
			const xml = match && (await find(match[1] ? Number(match[1]) : undefined));
			if (!xml) return new Response("Not found", { status: 404 });
			return new Response(xml, { headers: { "content-type": XML } });
		},
	};
}
