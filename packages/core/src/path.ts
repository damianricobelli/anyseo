import { fail } from "./dev";

export interface Segment {
	key: string;
	optional?: boolean;
	splat?: boolean;
}

/**
 * One reader for every router. Their syntaxes do not collide:
 * `[slug]`, `[[slug]]`, `[...rest]`, `[id=int]`, `$slug`, `{-$slug}`, `$`, `:slug`, `:slug?`, `:rest(.*)`, `*`, `(group)`.
 */
function segment(raw: string): string | Segment {
	if (/^\(.*\)$/.test(raw)) return "";
	let match = /^\[(\[)?(\.\.\.)?([^\]=]+)(?:=[^\]]+)?\]\]?$/.exec(raw);
	if (match) return { key: match[3] as string, optional: !!match[1], splat: !!match[2] };
	if (raw === "$") return { key: "_splat", splat: true };
	if (raw === "*") return { key: "*", splat: true };
	match = /^\{-\$(\w+)\}$/.exec(raw);
	if (match) return { key: match[1] as string, optional: true };
	match = /^\$(\w+)$/.exec(raw);
	if (match) return { key: match[1] as string };
	match = /^:(\w+)(?:\((.*)\))?([?*+])?$/.exec(raw);
	if (match) {
		const [, key, pattern, mod] = match;
		return {
			key: key as string,
			optional: mod === "?" || mod === "*",
			splat: pattern === ".*" || mod === "*" || mod === "+",
		};
	}
	return raw;
}

export const segments = (route: string) => route.split("/").map(segment);

export const isDynamic = (route: string, except: readonly string[] = []) =>
	segments(route).some((part) => typeof part !== "string" && !except.includes(part.key));

export const hasKey = (route: string, keys: readonly string[]) =>
	segments(route).find((part): part is Segment => typeof part !== "string" && keys.includes(part.key))?.key;

/** Fill a route pattern: `/blog/[slug]` + `{ slug: "a b" }` → `/blog/a%20b`. */
export function build(route: string, params: Record<string, unknown> = {}): string {
	const parts = segments(route).flatMap((part) => {
		if (typeof part === "string") return part ? [part] : [];
		const value = params[part.key];
		if (value == null || value === "" || (Array.isArray(value) && !value.length)) {
			if (part.optional) return [];
			return fail("SEO101", `The parameter "${part.key}" is missing for ${route}.`);
		}
		const values = Array.isArray(value) ? value : part.splat ? String(value).split("/") : [value];
		return [values.map((item) => encodeURIComponent(String(item))).join("/")];
	});
	return `/${parts.join("/")}`;
}

/** The regular expression of the paths a route pattern accepts. */
export function toRegExp(route: string): RegExp {
	const source = segments(route)
		.map((part) => {
			if (typeof part === "string") return part ? `/${part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}` : "";
			const value = part.splat ? "/.+" : "/[^/]+";
			return part.optional ? `(?:${value})?` : value;
		})
		.join("");
	return new RegExp(`^${source || "/"}/?$`);
}

/** The parameters of the same page in another language. An optional segment stays empty for the default one. */
export function withLocale(route: string, params: Record<string, unknown>, key: string, locale: string, main?: string) {
	const optional = segments(route).some((part) => typeof part !== "string" && part.key === key && part.optional);
	return { ...params, [key]: optional && locale === main ? undefined : locale };
}
