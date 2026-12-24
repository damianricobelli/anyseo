import { fail } from "./dev";
import { escapeHtml } from "./html";
import { hasKey, isDynamic, withLocale } from "./path";
import type { AnyPage, App, AppOptions, Listed, Path, RobotsRule, SiteConfig, SitemapEntry } from "./types";

export const LOCALE_KEYS = ["locale", "lang"] as const;
const LIMIT = 50_000;
const XML = "application/xml; charset=utf-8";
const iso = (value: Date | string | undefined) => (value instanceof Date ? value.toISOString() : value);

/** robots.txt matching: the longest rule wins, and Allow wins a tie. */
export function blockedBy(path: string, rule: Pick<RobotsRule, "allow" | "disallow">): string | undefined {
	const longest = (patterns: readonly string[] = []) =>
		patterns
			.filter((pattern) => {
				const source = pattern.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
				return new RegExp(`^${source}`).test(path);
			})
			.sort((a, b) => b.length - a.length)[0];
	const no = longest(rule.disallow);
	return no && no.length > (longest(rule.allow)?.length ?? 0) ? no : undefined;
}

/** `meta` reading data that is not there is the one failure worth naming. */
function resolveListed(page: AnyPage, params: Record<string, unknown>, data: unknown) {
	try {
		return page.resolve({ params, data });
	} catch (error) {
		if (data !== undefined) throw error;
		return fail(
			"SEO105",
			`An entry of ${page.route} has no data, so nothing says whether it is indexable. Add data, or indexed: true.`,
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
					listed as { params?: Record<string, unknown>; data?: unknown; indexed?: true; lastmod?: Date | string }[]
				).flatMap((entry) => {
					const lastmod = iso(entry.lastmod ?? page.definition.lastmod);
					const add = (params: Record<string, unknown>): SitemapEntry => {
						const path = page.path(params);
						if (entry.indexed) return { loc: page.url(params), path, route: page.route, lastmod, languages: {} };
						const head = resolveListed(page, params, entry.data);
						return { loc: head.url, path, route: page.route, lastmod, languages: head.languages, head };
					};
					if (!localeKey || entry.params?.[localeKey]) return [add(entry.params ?? {})];
					const main = (config.defaultLocale ?? config.locales?.[0]) as string;
					// One entry stands for every language: the page's own `alternates` say which exist, and where.
					const first = add(withLocale(page.route, { ...entry.params }, localeKey, main, main));
					const others = page.definition.alternates;
					const from =
						typeof others === "function"
							? others(entry.data, { params: entry.params, url: first.loc, locale: main as never, search: {} })
							: others;
					return (config.locales ?? []).flatMap((locale) => {
						const there = from?.[locale];
						if (there === false || typeof there === "string") return [];
						return [add(withLocale(page.route, { ...entry.params, ...(there as object) }, localeKey, locale, main))];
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
			const rule = blockedBy(entry.path, everyone);
			if (rule) fail("SEO103", `${entry.path} is in the sitemap and robots.txt blocks it with "${rule}".`);
			if (!found.has(entry.loc)) found.set(entry.loc, entry);
		}
		return [...found.values()];
	}

	async function sitemap(part?: number): Promise<string> {
		const all = await entries();
		const head = '<?xml version="1.0" encoding="UTF-8"?>\n';
		if (part === undefined && all.length > LIMIT) {
			const parts = Array.from({ length: Math.ceil(all.length / LIMIT) }, (_, index) => index + 1);
			const list = parts.map((n) => `<sitemap><loc>${new URL(`/sitemap-${n}.xml`, config.url).href}</loc></sitemap>`);
			return `${head}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.join("\n")}\n</sitemapindex>`;
		}
		const from = ((part ?? 1) - 1) * LIMIT;
		const urls = all.slice(from, from + LIMIT).map((entry) => {
			const links = Object.entries(entry.languages).map(
				([lang, href]) => `<xhtml:link rel="alternate" hreflang="${escapeHtml(lang)}" href="${escapeHtml(href)}"/>`,
			);
			const lastmod = entry.lastmod ? `<lastmod>${escapeHtml(entry.lastmod)}</lastmod>` : "";
			return `<url><loc>${escapeHtml(entry.loc)}</loc>${lastmod}${links.join("")}</url>`;
		});
		return `${head}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>`;
	}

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
		return `${[main, ...rules].map(block).join("\n\n")}\n\nSitemap: ${new URL("/sitemap.xml", config.url).href}\n`;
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
			if (!match) return new Response("Not found", { status: 404 });
			return new Response(await sitemap(match[1] ? Number(match[1]) : undefined), { headers: { "content-type": XML } });
		},
	};
}
