import {
	type AnyPage,
	type AnyRoutes,
	createSite,
	jsonLd,
	type Native as NativeBase,
	type Resolved,
	type Site,
	type SiteConfig,
} from "@anyseo/core";
import type { Metadata } from "next";
import { createElement, Fragment, type ReactNode } from "react";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";

/** Next writes its route types inside your project. `npx @anyseo/cli init` points this at them, once. */
// biome-ignore lint/suspicious/noEmptyInterface: filled by module augmentation.
export interface Register {}
export type Routes = Register extends { routes: infer R } ? R : AnyRoutes;

type Search = Promise<Record<string, string | string[] | undefined>>;
type Props<P> = { params: Promise<P>; searchParams?: Search };
type Load<P, D> = [D] extends [void] ? [] : [load: (params: P) => D | Promise<D>];
/** What a page gains here. */
export interface Extras<P, D> {
	/** `export const generateMetadata = blogPost.metadata(load)`. Wrap the query in React's `cache` to share it with the page. */
	metadata: (...load: Load<P, D>) => (props: Props<P>) => Promise<Metadata>;
	/** Next's Metadata has no place for structured data: render this in the page. */
	JsonLd: (props: { params?: P; data?: D }) => ReactNode;
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"]>;
}

export function toMetadata(head: Resolved): Metadata {
	const read = (key: string) =>
		head.tags.flatMap((tag) =>
			tag.tag === "meta" && "property" in tag.attrs && tag.attrs.property === key ? [tag.attrs.content] : [],
		)[0];
	const named = Object.fromEntries(
		head.tags.flatMap((tag) =>
			tag.tag === "meta" && "name" in tag.attrs ? [[tag.attrs.name, tag.attrs.content]] : [],
		),
	);
	const { description: _description, robots: _robots, "twitter:card": card, "twitter:site": account, ...other } = named;
	const image = head.image && {
		url: head.image.url,
		alt: head.image.alt,
		width: head.image.width,
		height: head.image.height,
	};
	return {
		title: { absolute: head.title },
		description: head.description,
		robots: head.indexable ? undefined : { index: false },
		alternates: head.canonical ? { canonical: head.canonical, languages: head.languages } : undefined,
		openGraph: {
			title: head.heading,
			description: head.description,
			type: read("og:type") as "website",
			url: head.canonical ?? head.url,
			siteName: read("og:site_name"),
			locale: read("og:locale"),
			images: image && [image],
		},
		twitter: {
			card: card as "summary",
			site: account,
			title: head.heading,
			description: head.description,
			images: image && [image],
		},
		other,
	};
}

/** Next gives a page its parameters as the URL has them, and `generateMetadata` already decoded. */
const decoded = (params: unknown) => {
	const one = (value: unknown): unknown => {
		if (Array.isArray(value)) return value.map(one);
		if (typeof value !== "string") return value;
		try {
			return decodeURIComponent(value);
		} catch {
			return value;
		}
	};
	return params && Object.fromEntries(Object.entries(params).map(([key, value]) => [key, one(value)]));
};

export function defineSite<const L extends string = never>(config: SiteConfig<L>): Site<Routes, L, Native> {
	return createSite<Routes, L, Native>(config, (page: AnyPage) => ({
		metadata: (load?: (params: unknown) => unknown) => async (props: Partial<Props<unknown>>) => {
			const params = (await props?.params) ?? {};
			// Reading searchParams makes a route dynamic, so only a page that declares them does.
			const search = page.definition.search?.length ? await props.searchParams : undefined;
			return toMetadata(page.resolve({ params, search, data: await load?.(params) }));
		},
		JsonLd: (props: { params?: unknown; data?: unknown }) =>
			createElement(
				Fragment,
				null,
				...page.resolve({ ...props, params: decoded(props.params) }).tags.flatMap((tag) =>
					tag.tag === "jsonld"
						? [
								createElement("script", {
									type: "application/ld+json",
									// biome-ignore lint/security/noDangerouslySetInnerHtml: `jsonLd` escapes every `<`, so it cannot close the script
									dangerouslySetInnerHTML: { __html: jsonLd(tag.json) },
								}),
							]
						: [],
				),
			),
	}));
}
