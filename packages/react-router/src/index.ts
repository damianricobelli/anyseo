import {
	type AnyPage,
	type AnyRoutes,
	createSite,
	type Native as NativeBase,
	type Resolved,
	resolveOr,
	type Site,
	type SiteConfig,
} from "@anyseo/core";
import type { Register } from "react-router";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";

type Resource = `${string}.${"xml" | "txt" | "json" | "md"}`;
/** The routes of `react-router typegen`. */
export type Routes = Register extends { pages: infer P }
	? { [K in keyof P as Exclude<K, Resource>]: P[K] extends { params: infer X } ? X : never }
	: AnyRoutes;

export type Descriptor =
	| { title: string }
	| { name: string; content: string }
	| { property: string; content: string }
	| { tagName: "link"; rel: string; href: string; hrefLang?: string }
	| { "script:ld+json": Record<string, any> };

/** What a page gains here. */
export interface Extras<P, D> {
	/** Goes in the route module: `export const meta = blogPost.meta`. */
	meta: (context: { params: P; loaderData?: D }) => Descriptor[];
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"]>;
}

export const toDescriptors = (head: Resolved): Descriptor[] =>
	head.tags.map((tag) => {
		if (tag.tag === "title") return { title: tag.text };
		if (tag.tag === "meta") return tag.attrs;
		if (tag.tag === "jsonld") return { "script:ld+json": tag.json };
		const { hreflang, ...link } = tag.attrs;
		return { tagName: "link", ...link, ...(hreflang && { hrefLang: hreflang }) };
	});

export function defineSite<const L extends string = never>(config: SiteConfig<L>): Site<Routes, L, Native> {
	return createSite<Routes, L, Native>(config, (page: AnyPage) => ({
		meta: (context: { params: unknown; loaderData?: unknown; location?: { search: string } }) =>
			toDescriptors(
				resolveOr(
					page,
					{
						params: context.params,
						data: context.loaderData,
						search: Object.fromEntries(new URLSearchParams(context.location?.search)),
					},
					config.name,
				),
			),
	}));
}
