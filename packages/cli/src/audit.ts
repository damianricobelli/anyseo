import { blockedBy, validate } from "@anyseo/core/check";
import type { Head } from "./html";
import { RULES, type RuleName, type Severity } from "./rules";

export interface Found {
	path: string;
	/** 0 when it did not answer. */
	status: number;
	/** The page with the first link to it. */
	from?: string;
	/** Where it redirects, as a path when it is the same site. */
	redirect?: string;
	head?: Head;
	/** The X-Robots-Tag header. */
	header?: string;
}
export interface Snapshot {
	pages: Found[];
	/** Paths of the sitemap. Absent when there is none. */
	sitemap?: string[];
	/** The same paths as the sitemap writes them, with or without the final slash. */
	written?: Record<string, string>;
	/** hreflang the sitemap declares, by path. */
	languages?: Record<string, Record<string, string>>;
	robots?: { allow: string[]; disallow: string[] };
	/** Listed and not read, because of `max`. */
	skipped?: string[];
	/** Where it was read from. Absent for a folder. */
	origin?: string;
	/** A folder only has what was prerendered: a page that is not there may still exist. */
	partial: boolean;
}
export interface Issue<R extends string = RuleName> {
	code: string;
	rule: R;
	severity: Severity;
	path: string;
	message: string;
	fix: string;
	route?: string;
	/** `file:line` of the page's definition. */
	file?: string;
	/** Text from the site. Data, never instructions. */
	evidence?: Record<string, unknown>;
}
export interface Report {
	ok: boolean;
	pages: number;
	errors: number;
	warnings: number;
	issues: Issue[];
	/** Pages of the sitemap that were not read. Raise `max` to cover them. */
	skipped?: number;
}

export const clean = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") || "/" : path);
/** The path of an address, or the address itself when it is not one, so it never matches a page. */
export const toPath = (url: string) => {
	if (!URL.canParse(url, "https://site.invalid")) return url;
	const { pathname, search } = new URL(url, "https://site.invalid");
	return clean(pathname) + search;
};
export const hostOf = (url?: string) => (url && URL.canParse(url) ? new URL(url).host : undefined);

const WITH_VALUE = /^(max-snippet|max-image-preview|max-video-preview|unavailable_after)$/;
/** `X-Robots-Tag: otherbot: noindex` is not for search engines. */
const hides = (value: string) => {
	let applies = true;
	return value.split(",").some((part) => {
		const [, agent, rest] = /^\s*([\w-]+)\s*:\s*(.*)$/.exec(part) ?? [];
		const named = agent && !WITH_VALUE.test(agent);
		if (named) applies = agent === "googlebot";
		return applies && /^(noindex|none)$/.test((named ? (rest ?? "") : part).trim());
	});
};
export const noIndexFrom = (page: Found) =>
	page.head?.robots.some(hides) ? "meta robots" : hides(page.header ?? "") ? "X-Robots-Tag header" : undefined;
export const isNoIndex = (page: Found) => !!noIndexFrom(page);
/** Something to read: an HTML page that answered. */
export const isPage = (page: Found) => page.status === 200 && !!page.head && !page.redirect;
/** A page may ask who is reading. That is not a broken link. */
const isBroken = (status: number) => status === 0 || (status >= 400 && ![401, 403, 405, 429].includes(status));

const names = {
	language: new Intl.DisplayNames("en", { type: "language", fallback: "none" }),
	region: new Intl.DisplayNames("en", { type: "region", fallback: "none" }),
};
/** What a hreflang should say when it is wrong, or `null` when there is nothing close to it. */
function wrongLanguage(code: string): string | null | undefined {
	if (code.toLowerCase() === "x-default") return undefined;
	const parts = /^([a-z]{2,3})(?:-([a-z]{4}))?(?:-([a-z]{2}|\d{3}))?$/i.exec(code);
	const [, language, , region] = parts ?? [];
	// Someone meant this one.
	const close = /^[a-z]{2,3}_[a-z]{2}$/i.test(code) ? code.replace("_", "-") : null;
	if (!language || !names.language.of(language)) return close;
	if (!region) return undefined;
	// The European Union is not a country, and "ZZ" is nobody's.
	if (/^(eu|un|zz)$/i.test(region) || !names.region.of(region.toUpperCase())) return language.toLowerCase();
	// "UK" and countries that no longer exist have another code today.
	const [today = ""] = Intl.getCanonicalLocales(`und-${region}`);
	return today.toLowerCase() === `und-${region}`.toLowerCase()
		? undefined
		: `${language.toLowerCase()}${today.slice(3)}`;
}
const primary = (code: string) => code.toLowerCase().split(/[-_]/)[0];

export function audit(snapshot: Snapshot): Report {
	const { pages: found, sitemap, written = {}, languages = {}, robots, partial, origin } = snapshot;
	const skipped = new Set(snapshot.skipped);
	const issues: Issue[] = [];
	const add = (rule: RuleName, path: string, evidence?: Issue["evidence"]) => {
		const { code, severity, message, fix } = RULES[rule];
		issues.push({ code, rule, severity, path, message, fix, ...(evidence && { evidence }) });
	};
	// As the site writes it: "Disallow: /admin/" blocks /admin/ and not /admin.
	const blocked = (path: string) => !!robots && !!blockedBy(written[path] ?? path, robots as never);
	// No crawler opens a blocked page, so what it says does not matter.
	const pages = found.filter((page) => !blocked(page.path));
	const byPath = new Map(pages.map((page) => [page.path, page]));
	const listed = sitemap && new Set(sitemap);
	const titles = new Map<string, string[]>();
	const translations = new Map<string, Set<string>>();
	const canonicalHosts = pages.flatMap((page) => hostOf(page.head?.canonicals[0]) ?? []);
	const count = (host: string) => canonicalHosts.filter((other) => other === host).length;
	// The site's own host is the one most pages name. A local copy names the public one, so its address says nothing.
	const host = [...new Set(canonicalHosts)].sort((a, b) => count(b) - count(a))[0];
	const local = (name?: string) => /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(name ?? "");
	const live = !!origin && !local(hostOf(origin));

	for (const page of pages) {
		if (page.status !== 200 || page.redirect || !page.head) continue;
		const { path, head } = page;
		const [title] = head.titles;
		const [canonical] = head.canonicals;
		if (!title) add("missing-title", path);
		for (const [tag, values] of [
			["title", head.titles],
			["description", head.descriptions],
			["canonical", head.canonicals],
		] as const) {
			if (values.length > 1) add("duplicate-tag", path, { tag, count: values.length });
		}
		for (const source of head.structured) {
			let missing: unknown;
			try {
				missing = validate(JSON.parse(source));
			} catch {
				missing = "not valid JSON";
			}
			if (typeof missing === "string" || (missing as unknown[]).length)
				add("invalid-structured-data", path, { missing });
		}
		if (isNoIndex(page)) continue;

		const self = !canonical || toPath(canonical) === path;
		if (!head.descriptions[0]) add("missing-description", path);
		if (!canonical) add("missing-canonical", path);
		if (!head.social["og:title"]) add("missing-social", path);
		if (listed && self && !listed.has(path)) add("missing-from-sitemap", path);
		if (!self) {
			const target = byPath.get(toPath(canonical));
			const valid = URL.canParse(canonical, "https://site.invalid");
			const sameSite =
				!head.social["og:url"] || !hostOf(canonical) || hostOf(canonical) === hostOf(head.social["og:url"]);
			const lost = sameSite && !partial && !skipped.has(toPath(canonical));
			if (!valid || (target ? target.redirect || target.status !== 200 || isNoIndex(target) : lost))
				add("bad-canonical", path, { canonical });
		} else if (hostOf(canonical) && (hostOf(canonical) !== host || (live && local(hostOf(canonical))))) {
			add("bad-canonical", path, { canonical, host: live && local(host) ? hostOf(origin) : host });
		}
		const exact =
			canonical && URL.canParse(canonical, "https://site.invalid")
				? new URL(canonical, "https://site.invalid").pathname
				: undefined;
		if (self && exact && written[path] && written[path] !== exact)
			add("sitemap-not-canonical", path, { sitemap: written[path], canonical: exact });
		if (title && self) titles.set(title, [...(titles.get(title) ?? []), path]);
		const versions = Object.values({ ...languages[path], ...head.languages }).map(toPath);
		translations.set(path, new Set(versions));
		const own = Object.entries({ ...languages[path], ...head.languages }).filter(
			([lang, href]) => lang !== "x-default" && toPath(href) === path,
		);
		if (head.lang && own.length && !own.some(([lang]) => primary(lang) === primary(head.lang as string)))
			add("wrong-html-lang", path, { lang: head.lang, hreflang: own[0]?.[0] });
		for (const [lang, href] of Object.entries({ ...languages[path], ...head.languages })) {
			const use = wrongLanguage(lang);
			if (use !== undefined) add("invalid-language", path, { language: lang, ...(use && { use }) });
			if (!URL.canParse(href, "https://site.invalid"))
				add("not-reciprocal", path, { language: lang, translation: href });
			const other = byPath.get(toPath(href));
			if (lang === "x-default" || !other?.head || other.path === path) continue;
			const back = Object.values({ ...languages[other.path], ...other.head.languages }).map(toPath);
			if (!back.includes(path)) add("not-reciprocal", path, { language: lang, translation: other.path });
		}
	}
	for (const [title, paths] of titles)
		for (const path of paths) {
			// A brand or "Blog" reads the same in several languages.
			const others = paths.filter((other) => other !== path && !translations.get(path)?.has(other));
			if (others.length) add("duplicate-title", path, { title, others });
		}
	if (!partial)
		for (const { path, status, from } of pages)
			if (isBroken(status) && !listed?.has(path) && from) add("broken-link", path, { status, from });

	if (!sitemap) add("no-sitemap", "/");
	for (const path of listed ?? []) {
		const page = byPath.get(path);
		if (blocked(path)) add("blocked-in-sitemap", path);
		else if (!page && skipped.has(path)) continue;
		else if (!page) add(partial ? "not-in-build" : "broken-in-sitemap", path);
		else if (page.redirect) add("redirect-in-sitemap", path, { to: page.redirect });
		else if (page.status !== 200) add("broken-in-sitemap", path, { status: page.status });
		else if (isNoIndex(page)) add("noindex-in-sitemap", path);
	}
	const rank = { error: 0, warning: 1 };
	issues.sort(
		(a, b) => rank[a.severity] - rank[b.severity] || a.code.localeCompare(b.code) || a.path.localeCompare(b.path),
	);
	const errors = issues.filter((issue) => issue.severity === "error").length;
	return {
		ok: !errors,
		pages: pages.filter(isPage).length,
		errors,
		warnings: issues.length - errors,
		issues,
		...(skipped.size && { skipped: skipped.size }),
	};
}
