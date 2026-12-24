import { createSite } from "./site";
import type { AnyRoutes, Native, Site, SiteConfig } from "./types";

/** Augment it when no binding fits: `declare module "@anyseo/core" { interface Register { routes: MyRoutes } }`. */
// biome-ignore lint/suspicious/noEmptyInterface: filled by module augmentation.
export interface Register {}
type Routes = Register extends { routes: infer R } ? R : AnyRoutes;

/** The site with no framework: pages, heads, sitemap and robots.txt as data. */
export const defineSite = <const L extends string = never>(config: SiteConfig<L>): Site<Routes, L, Native> =>
	createSite<Routes, L, Native>(config);

export { type Code, DOCS, development, fail, warn } from "./dev";
export { escapeHtml, jsonLd, toHtml } from "./html";
export { build, isDynamic, toRegExp } from "./path";
export * from "./schema";
export { createSite, resolveOr } from "./site";
export type * from "./types";
