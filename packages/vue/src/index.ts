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

type Source<P, D, L> = () => ({} extends P ? { params?: P } : { params: P }) &
	([D] extends [void] ? { data?: undefined } : { data: D | null | undefined }) & {
		search?: Record<string, unknown>;
		locale?: L | undefined;
	};
type SourceArgs<P, D, L> =
	{} extends ReturnType<Source<P, D, L>> ? [source?: Source<P, D, L>] : [source: Source<P, D, L>];
/** What a page gains here. */
export interface Extras<P, D, L = string> {
	/** Call it in `setup`. It follows the refs the function reads. */
	useSeo: (...args: SourceArgs<P, D, L>) => void;
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"], this["locale"]>;
}

export const defineSite: <const L extends string = never>(config: SiteConfig<L>) => Site<Routes, L, Native> =
	bind<Routes>(useHead);
