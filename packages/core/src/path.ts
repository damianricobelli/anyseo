import { fail } from "./dev";

export interface Segment {
	key: string;
	optional?: boolean;
	splat?: boolean;
}

/** One piece between slashes: its fixed text and its parameters, in order. `[slug]` is a single parameter. */
type Part = readonly (string | Segment)[];

/** A parameter that shares its segment with text or with another one: `post-[id]`, `[a]-[b]`, `{$name}.txt`, `post-:id()`. */
const INSIDE = /\[([^\][=.]+)(?:=[^\]]+)?\]|\{\$(\w+)\}|:(\w+)(?:\([^)]*\))?/g;

/**
 * One reader for every router. Their syntaxes do not collide:
 * `[slug]`, `[[slug]]`, `[...rest]`, `[id=int]`, `$slug`, `{-$slug}`, `$`, `:slug`, `:slug?`, `:rest(.*)`, `*`, `(group)`.
 */
function segment(raw: string): Part {
	if (/^\(.*\)$/.test(raw) || !raw) return [];
	let match = /^\[(\[)?(\.\.\.)?([^\]=]+)(?:=[^\]]+)?\]\]?$/.exec(raw);
	if (match) return [{ key: match[3] as string, optional: !!match[1], splat: !!match[2] }];
	if (raw === "$") return [{ key: "_splat", splat: true }];
	if (raw === "*") return [{ key: "*", splat: true }];
	match = /^\{-\$(\w+)\}$/.exec(raw);
	if (match) return [{ key: match[1] as string, optional: true }];
	match = /^\$(\w+)$/.exec(raw);
	if (match) return [{ key: match[1] as string }];
	match = /^:([\w-]+)(?:\((.*)\))?([?*+])?$/.exec(raw);
	if (match) {
		const [, key, pattern, mod] = match;
		return [
			{
				key: key as string,
				optional: mod === "?" || mod === "*",
				splat: pattern === ".*" || mod === "*" || mod === "+",
			},
		];
	}
	const parts: (string | Segment)[] = [];
	let from = 0;
	for (const found of raw.matchAll(INSIDE)) {
		if (found.index > from) parts.push(raw.slice(from, found.index));
		parts.push({ key: (found[1] ?? found[2] ?? found[3]) as string });
		from = found.index + found[0].length;
	}
	if (from < raw.length) parts.push(raw.slice(from));
	return parts;
}

export const segments = (route: string) =>
	route
		.split("/")
		.map(segment)
		.filter((part) => part.length);
const keys = (route: string) =>
	segments(route)
		.flat()
		.filter((part): part is Segment => typeof part !== "string");

export const isDynamic = (route: string, except: readonly string[] = []) =>
	keys(route).some((part) => !except.includes(part.key));

export const hasKey = (route: string, wanted: readonly string[]) =>
	keys(route).find((part) => wanted.includes(part.key))?.key;

/** Fill a route pattern: `/blog/[slug]` + `{ slug: "a b" }` → `/blog/a%20b`. `without` leaves one parameter out. */
export function build(route: string, params: Record<string, unknown> = {}, without?: string): string {
	const fill = (part: string | Segment): string => {
		if (typeof part === "string") return part;
		if (part.key === without) return "";
		const value = params[part.key];
		if (value == null || value === "" || (Array.isArray(value) && !value.length)) {
			// Every router but Next also matches `/files` with an empty catch-all, and there it is the page itself.
			if (part.optional || part.splat) return "";
			return fail("SEO101", `The parameter "${part.key}" is missing for ${route}.`);
		}
		const values = Array.isArray(value) ? value : part.splat ? String(value).split("/") : [value];
		return values.map((item) => encodeURIComponent(String(item))).join("/");
	};
	const path = segments(route)
		.map((part) => part.map(fill).join(""))
		.filter(Boolean)
		.join("/");
	// A URL reads these as "go up", so the page would take the address of another one.
	if (path.split("/").some((name) => name === "." || name === ".."))
		return fail("SEO101", `A parameter of ${route} is "." or "..", which is not a page.`);
	return `/${path}`;
}

/** The regular expression of the paths a route pattern accepts. */
export function toRegExp(route: string): RegExp {
	const source = segments(route)
		.map((parts) => {
			const inside = parts.map((part) =>
				typeof part === "string" ? part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : part.splat ? ".+" : "[^/]+",
			);
			const [only] = parts;
			return typeof only !== "string" && (only?.optional || only?.splat)
				? `(?:/${inside.join("")})?`
				: `/${inside.join("")}`;
		})
		.join("");
	return new RegExp(`^${source || "/"}/?$`);
}

/** The parameters of the same page in another language. An optional segment stays empty for the default one. */
export function withLocale(route: string, params: Record<string, unknown>, key: string, locale: string, main?: string) {
	const optional = keys(route).some((part) => part.key === key && part.optional);
	return { ...params, [key]: optional && locale === main ? undefined : locale };
}

/** `path` under the site's address, which may have a folder of its own: `https://acme.com/shop`. */
export const under = (site: string, path: string) => {
	const { origin, pathname } = new URL(site);
	return new URL(origin + pathname.replace(/\/+$/, "") + (path.startsWith("/") ? path : `/${path}`)).href;
};

/** The opposite of `under`: the path inside the site's folder. An address outside of it keeps its whole path. */
export const below = (site: string, href: string) => {
	const folder = new URL(site).pathname.replace(/\/+$/, "");
	const { pathname, search } = new URL(href);
	return (pathname.startsWith(`${folder}/`) ? pathname.slice(folder.length) : pathname) + search;
};
