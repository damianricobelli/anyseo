import type { AnyRoutes, Native as NativeBase, Site, SiteConfig } from "@anyseo/core";
import { useHead } from "@unhead/vue";
import type { RouteNamedMap } from "vue-router/auto-routes";
import { bind } from "./bind";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";

/** For routes written by hand: `declare module "@anyseo/vue" { interface Register { routes: MyRoutes } }`. */
// biome-ignore lint/suspicious/noEmptyInterface: filled by module augmentation.
export interface Register {}
type Info = { path: string; paramsRaw: unknown };
type Generated = {
	[K in keyof RouteNamedMap as RouteNamedMap[K] extends Info
		? RouteNamedMap[K]["path"]
		: never]: RouteNamedMap[K] extends Info ? RouteNamedMap[K]["paramsRaw"] : never;
};
/** The routes of Vue Router's file-based routing, unless `Register` says otherwise. */
export type Routes = Register extends { routes: infer R }
	? R
	: [keyof Generated] extends [never]
		? AnyRoutes
		: Generated;

type Source<P, D> = () => ({} extends P ? { params?: P } : { params: P }) &
	([D] extends [void] ? { data?: undefined } : { data: D | null | undefined }) & { search?: Record<string, unknown> };
type SourceArgs<P, D> = {} extends ReturnType<Source<P, D>> ? [source?: Source<P, D>] : [source: Source<P, D>];
/** What a page gains here. */
export interface Extras<P, D> {
	/** Call it in `setup`. It follows the refs the function reads. */
	useSeo: (...args: SourceArgs<P, D>) => void;
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"]>;
}

export const defineSite: <const L extends string = never>(config: SiteConfig<L>) => Site<Routes, L, Native> =
	bind<Routes>(useHead);
