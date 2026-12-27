import { type AnyPage, createSite, type Native as NativeBase, type Site, type SiteConfig } from "@anyseo/core";
import type { Component } from "svelte";
import type { PageRouteId, RouteParams } from "$app/types";
import Head from "./Head.svelte";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";

/** The routes SvelteKit generates. Layouts and endpoints are not pages, so they are not here. */
export type Routes = { [K in PageRouteId]: RouteParams<K> };

type Props<P, D, L> = ({} extends P ? { params?: P } : { params: P }) &
	([D] extends [void] ? { data?: undefined } : { data: D | null | undefined }) & {
		search?: Record<string, string>;
		locale?: L | undefined;
	};
/** What a page gains here. */
export interface Extras<P, D, L = string> {
	/** `<blogPost.Seo {params} {data} />`, anywhere in the page. */
	Seo: Component<Props<P, D, L>>;
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"], this["locale"]>;
}

export function defineSite<const L extends string = never>(config: SiteConfig<L>): Site<Routes, L, Native> {
	return createSite<Routes, L, Native>(config, (page: AnyPage) => ({
		// Getters, so the component keeps following props that change.
		Seo: (internals: never, props: { params?: unknown; data?: unknown; search?: unknown; locale?: string }) =>
			(Head as unknown as (internals: never, props: object) => unknown)(internals, {
				page,
				name: config.name,
				get params() {
					return props.params;
				},
				get data() {
					return props.data;
				},
				get search() {
					return props.search;
				},
				get locale() {
					return props.locale;
				},
			}),
	}));
}
