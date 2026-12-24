import { blockedBy, validate } from "@anyseo/core/check";
import type { Head } from "./html";
import { RULES, type RuleName, type Severity } from "./rules";

export interface Found {
	path: string;
	status: number;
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
}

export const clean = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") || "/" : path);
export const toPath = (url: string) => {
	const { pathname, search } = new URL(url, "https://site.invalid");
	return clean(pathname) + search;
};
export const isNoIndex = (page: Found) =>
	/\b(noindex|none)\b/.test([...(page.head?.robots ?? []), page.header ?? ""].join(","));

export function audit({ pages: found, sitemap, written = {}, languages = {}, robots, partial }: Snapshot): Report {
	const issues: Issue[] = [];
	const add = (rule: RuleName, path: string, evidence?: Issue["evidence"]) => {
		const { code, severity, message, fix } = RULES[rule];
		issues.push({ code, rule, severity, path, message, fix, ...(evidence && { evidence }) });
	};
	const blocked = (path: string) => !!robots && !!blockedBy(path, robots as never);
	// No crawler opens a blocked page, so what it says does not matter.
	const pages = found.filter((page) => !blocked(page.path));
	const byPath = new Map(pages.map((page) => [page.path, page]));
	const listed = sitemap && new Set(sitemap);
	const titles = new Map<string, string[]>();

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
			const sameSite =
				!head.social["og:url"] ||
				new URL(canonical, "https://site.invalid").host === new URL(head.social["og:url"], "https://site.invalid").host;
			if (target ? target.redirect || target.status !== 200 || isNoIndex(target) : sameSite && !partial)
				add("bad-canonical", path, { canonical });
		}
		const exact = canonical && new URL(canonical, "https://site.invalid").pathname;
		if (self && exact && written[path] && written[path] !== exact)
			add("sitemap-not-canonical", path, { sitemap: written[path], canonical: exact });
		if (title && self) titles.set(title, [...(titles.get(title) ?? []), path]);
		for (const [lang, href] of Object.entries({ ...languages[path], ...head.languages })) {
			const other = byPath.get(toPath(href));
			if (lang === "x-default" || !other?.head || other.path === path) continue;
			const back = Object.values({ ...languages[other.path], ...other.head.languages }).map(toPath);
			if (!back.includes(path)) add("not-reciprocal", path, { language: lang, translation: other.path });
		}
	}
	for (const [title, paths] of titles)
		if (paths.length > 1)
			for (const path of paths)
				add("duplicate-title", path, { title, others: paths.filter((other) => other !== path) });

	if (!sitemap) add("no-sitemap", "/");
	for (const path of listed ?? []) {
		const page = byPath.get(path);
		if (blocked(path)) add("blocked-in-sitemap", path);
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
		pages: pages.filter((page) => page.head && !page.redirect).length,
		errors,
		warnings: issues.length - errors,
		issues,
	};
}
