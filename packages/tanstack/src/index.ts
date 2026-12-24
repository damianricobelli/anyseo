import {
	type AnyPage,
	createSite,
	development,
	type Native as NativeBase,
	type Resolved,
	resolveOr,
	type Site,
	type SiteConfig,
	warn,
} from "@anyseo/core";
import type { FileRoutesByPath, ResolveParams } from "@tanstack/react-router";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";

type FullPath = FileRoutesByPath[keyof FileRoutesByPath] extends infer R
	? R extends { fullPath: infer P extends string }
		? P
		: never
	: never;
/** Server routes such as /sitemap.xml, and layouts whose page is their index route. */
type NotPage<P extends string> = P extends "" | `${string}.${"xml" | "txt" | "json" | "md"}`
	? P
	: `${P}/` extends FullPath
		? P
		: never;
/**
 * The routes TanStack Router generates. Read from each route's literal
 * `fullPath`: going through `typeof routeTree` would be circular, because the
 * tree depends on each route's `head`, and would turn `loaderData` into `any`.
 */
export type Routes = {
	[P in Exclude<FullPath, NotPage<FullPath>> as P extends "/"
		? P
		: P extends `${infer Clean}/`
			? Clean
			: P]: ResolveParams<P>;
};

/** JSON-LD also travels here, under a `script:ld+json` key that the router reads and its types do not mention. */
type HeadTag = { title?: string; name?: string; property?: string; content?: string };
export interface Head {
	meta: HeadTag[];
	links: { rel: string; href: string; hrefLang?: string }[];
}
/** What a page gains here. */
export interface Extras<P, D> {
	/** Goes in the route: `head: blogPost.head`. Reads what the route's own loader returned. */
	head: (context: { params: P; loaderData?: D }) => Head;
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"]>;
}

export function toHead(head: Resolved): Head {
	const meta: HeadTag[] = [];
	const links: Head["links"] = [];
	for (const tag of head.tags) {
		if (tag.tag === "title") meta.push({ title: tag.text });
		else if (tag.tag === "meta") meta.push(tag.attrs);
		else if (tag.tag === "jsonld") meta.push({ "script:ld+json": tag.json } as HeadTag);
		else
			links.push({
				rel: tag.attrs.rel,
				href: tag.attrs.href,
				...(tag.attrs.hreflang && { hrefLang: tag.attrs.hreflang }),
			});
	}
	return { meta, links };
}

interface RouteContext {
	params: Record<string, unknown>;
	loaderData?: unknown;
	match?: { status?: string; search?: unknown };
}

export function defineSite<const L extends string = never>(config: SiteConfig<L>): Site<Routes, L, Native> {
	return createSite<Routes, L, Native>(config, (page: AnyPage) => ({
		head(context: RouteContext) {
			const head = resolveOr(
				page,
				{ params: context.params, data: context.loaderData, search: context.match?.search },
				config.name,
			);
			// The types cannot see a route with no loader: its data is just absent.
			if (
				development() &&
				context.loaderData === undefined &&
				!head.canonical &&
				head.indexable &&
				context.match?.status === "success"
			) {
				warn(
					"SEO102",
					`${page.route} needs data for its SEO and its route has no loader, or the loader returns nothing.`,
				);
			}
			return toHead(head);
		},
	}));
}
