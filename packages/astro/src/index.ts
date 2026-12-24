import {
	type AnyPage,
	type AnyRoutes,
	createSite,
	type Input,
	type Native as NativeBase,
	type Site,
	type SiteConfig,
	toHtml,
} from "@anyseo/core";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";

/** Filled by `@anyseo/astro/integration`, which reads the routes Astro resolved. */
// biome-ignore lint/suspicious/noEmptyInterface: filled by module augmentation.
export interface Register {}
export type Routes = Register extends { routes: infer R } ? R : AnyRoutes;

type Args<P, D> = {} extends Input<P, D> ? [input?: Input<P, D>] : [input: Input<P, D>];
/** What a page gains here. */
export interface Extras<P, D> {
	/** Escaped HTML for `<Fragment set:html={blogPost.head({ params, data })} />`. */
	head: (...args: Args<P, D>) => string;
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"]>;
}

export function defineSite<const L extends string = never>(config: SiteConfig<L>): Site<Routes, L, Native> {
	return createSite<Routes, L, Native>(config, (page: AnyPage) => ({
		head: (input?: object) => toHtml(page.resolve(input)),
	}));
}
