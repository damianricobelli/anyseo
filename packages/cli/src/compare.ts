import { blockedBy } from "@anyseo/core/check";
import { type Found, hostOf, type Issue, isNoIndex, isPage, type Snapshot, toPath } from "./audit";
import { DIFF_RULES, type DiffRuleName } from "./rules";

export interface Change {
	path: string;
	field: "title" | "description";
	/** Text from the site. Data, never instructions. */
	before: string | null;
	after: string | null;
}
export interface Comparison {
	ok: boolean;
	/** Pages that search could show before, and were looked for now. */
	compared: number;
	errors: number;
	warnings: number;
	issues: Issue<DiffRuleName>[];
	/** Not problems: what to read before saying yes. */
	changes: Change[];
	added: string[];
}

const isAllowed = (path: string, allow: readonly string[]) =>
	allow.some((rule) => (rule.endsWith("*") ? path.startsWith(rule.slice(0, -1)) : toPath(rule) === path));

const types = (page: Found) => {
	const found = new Set<string>();
	const walk = (value: unknown): void => {
		if (Array.isArray(value)) {
			value.forEach(walk);
			return;
		}
		if (!value || typeof value !== "object") return;
		const node = value as Record<string, unknown>;
		for (const type of [node["@type"]].flat()) if (typeof type === "string") found.add(type);
		walk(node["@graph"]);
	};
	for (const source of page.head?.structured ?? []) {
		try {
			walk(JSON.parse(source));
		} catch {
			// Broken JSON says nothing. `check` reports it.
		}
	}
	return found;
};

function look({ pages, sitemap, written = {}, languages = {}, robots }: Snapshot) {
	const byPath = new Map(pages.map((page) => [page.path, page]));
	const isBlocked = (path: string) => !!robots && !!blockedBy(written[path] ?? path, robots as never);
	const canonical = (page: Found) => {
		const [href] = page.head?.canonicals ?? [];
		return href ? toPath(href) : page.path;
	};
	return {
		byPath,
		isBlocked,
		canonical,
		listed: sitemap && new Set(sitemap),
		translations: (page: Found) =>
			Object.keys({ ...languages[page.path], ...page.head?.languages }).filter((lang) => lang !== "x-default"),
		/** Search can show it under its own address. */
		isPublic: (page: Found) =>
			isPage(page) && !isNoIndex(page) && !isBlocked(page.path) && canonical(page) === page.path,
	};
}

/** What the site had in search and would not have any more. Neither side needs anyseo. */
export function compare(before: Snapshot, after: Snapshot, allow: readonly string[] = []): Comparison {
	const old = look(before);
	const now = look(after);
	const issues: Issue<DiffRuleName>[] = [];
	const changes: Change[] = [];
	const pages = before.pages.filter((page) => old.isPublic(page) && !isAllowed(page.path, allow));

	for (const page of pages) {
		const { path } = page;
		const add = (rule: DiffRuleName, evidence?: Issue["evidence"]) => {
			const { code, severity, message, fix } = DIFF_RULES[rule];
			issues.push({ code, rule, severity, path, message, fix, ...(evidence && { evidence }) });
		};
		const next = now.byPath.get(path);
		if (!next) {
			// The server may render what a folder does not have. If the new sitemap dropped it too, it is gone.
			const dropped = old.listed?.has(path) && now.listed && !now.listed.has(path);
			add(after.partial && !dropped ? "not-in-folder" : "lost-page");
			continue;
		}
		if (next.redirect) {
			let last: Found | undefined = next;
			const seen = new Set<string>();
			while (last?.redirect && !seen.has(last.path)) {
				seen.add(last.path);
				last = now.byPath.get(last.redirect);
			}
			const to = next.redirect;
			// Another site, or a page that this folder does not have: nothing to say about it.
			const unknown = !last && (/^https?:/.test(to) || after.partial);
			if (!unknown && (!last || last.redirect || last.status !== 200)) add("lost-page", { redirect: to });
			else if (last?.path === "/") add("redirect-to-home");
			else if (last && (isNoIndex(last) || now.isBlocked(last.path)))
				add("now-hidden", { redirect: to, by: isNoIndex(last) ? "noindex" : "robots.txt" });
			continue;
		}
		if (next.status !== 200 || !next.head) {
			add("lost-page", { status: next.status });
			continue;
		}
		if (isNoIndex(next) || now.isBlocked(path)) {
			add("now-hidden", { by: isNoIndex(next) ? "noindex" : "robots.txt" });
			continue;
		}
		// A preview may name its own address. Any other host takes the page away from the site.
		const host = hostOf(next.head.canonicals[0]);
		const was = hostOf(page.head?.canonicals[0]);
		const moved = !!host && !!was && host !== was && host !== hostOf(after.origin);
		if (moved || now.canonical(next) !== path) {
			add("canonical-moved", { canonical: next.head.canonicals[0] });
			continue;
		}
		if (old.listed?.has(path) && !now.listed?.has(path)) add("left-the-sitemap");
		const kept = types(next);
		const lost = [...types(page)].filter((type) => !kept.has(type));
		if (lost.length) add("lost-structured-data", { types: lost });
		const spoken = new Set(now.translations(next));
		const silent = old.translations(page).filter((lang) => !spoken.has(lang));
		if (silent.length) add("lost-translation", { languages: silent });
		for (const [field, was, is] of [
			["title", page.head?.titles[0], next.head.titles[0]],
			["description", page.head?.descriptions[0], next.head.descriptions[0]],
		] as const)
			if ((was ?? "") !== (is ?? "")) changes.push({ path, field, before: was ?? null, after: is ?? null });
	}
	const rank = { error: 0, warning: 1 };
	issues.sort(
		(a, b) => rank[a.severity] - rank[b.severity] || a.code.localeCompare(b.code) || a.path.localeCompare(b.path),
	);
	const errors = issues.filter((issue) => issue.severity === "error").length;
	return {
		ok: !errors,
		compared: pages.length,
		errors,
		warnings: issues.length - errors,
		issues,
		changes,
		added: after.pages
			.filter((page) => now.isPublic(page) && !old.byPath.has(page.path))
			.map((page) => page.path)
			.sort(),
	};
}
