import { compare, type DiffRuleName, type Found, type Issue, readHead, type Snapshot } from "@anyseo/cli/engine";

export const CHANGES = {
	rename: "Rename /about to /about-us",
	redirect: "Redirect the old address",
	noindex: "Ship the noindex of the staging site",
	rewrite: "Rebuild the chair page, without its product data",
	title: "Write a better title for the home page",
} as const;
export type ReleaseChange = keyof typeof CHANGES;

const page = (path: string, title: string, more = ""): Found => ({
	path,
	status: 200,
	head: readHead(
		`<title>${title}</title><meta name="description" content="${title}"><link rel="canonical" href="https://acme.com${path}">${more}`,
	),
});
const CHAIR = '<script type="application/ld+json">{"@type":"Product","name":"The Oak chair"}</script>';
const site = (pages: Found[]): Snapshot => ({
	pages,
	sitemap: pages.filter((item) => item.head).map((item) => item.path),
	partial: false,
});
const LIVE = site([
	page("/", "Acme"),
	page("/chair", "The Oak chair", CHAIR),
	page("/guide", "How to look after a chair"),
	page("/about", "Who makes the chairs"),
]);

export interface Row {
	path: string;
	state: "same" | "changed" | "new" | "moved" | "warning" | "error";
	issue?: Issue<DiffRuleName>;
	before?: string | null;
	after?: string | null;
}

/** The site that is live against the one with these changes, as `anyseo diff` sees them. */
export function release(changes: ReadonlySet<ReleaseChange>) {
	const has = (change: ReleaseChange) => changes.has(change);
	const about = page(has("rename") ? "/about-us" : "/about", "Who makes the chairs");
	const next = site([
		page("/", has("title") ? "Acme · Chairs that last" : "Acme"),
		page("/chair", "The Oak chair", has("rewrite") ? "" : CHAIR),
		page("/guide", "How to look after a chair", has("noindex") ? '<meta name="robots" content="noindex">' : ""),
		about,
		...(has("rename")
			? [has("redirect") ? { path: "/about", status: 308, redirect: "/about-us" } : { path: "/about", status: 404 }]
			: []),
	]);
	const result = compare(LIVE, next);
	const rows = LIVE.pages.map(({ path }): Row => {
		const issue = result.issues.find((item) => item.path === path);
		if (issue) return { path, state: issue.severity, issue };
		const change = result.changes.find((item) => item.path === path);
		if (change) return { path, state: "changed", before: change.before, after: change.after };
		const to = next.pages.find((item) => item.path === path)?.redirect;
		return to ? { path, state: "moved", after: to } : { path, state: "same" };
	});
	return { ...result, rows: [...rows, ...result.added.map((path): Row => ({ path, state: "new" }))] };
}
