import { DestroyRef, DOCUMENT, effect, inject } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import {
	type AnyPage,
	type AnyRoutes,
	createSite,
	jsonLd,
	type Native as NativeBase,
	type Resolved,
	resolveOr,
	type Site,
	type SiteConfig,
} from "@anyseo/core";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";

/** `declare module "@anyseo/angular" { interface Register { routes: RoutesOf<typeof routes> } }` */
// biome-ignore lint/suspicious/noEmptyInterface: filled by module augmentation.
export interface Register {}
type RouteMap = Register extends { routes: infer R } ? R : AnyRoutes;

type Join<A extends string, B extends string> = B extends "" ? (A extends "" ? "/" : A) : `${A}/${B}`;
type Trim<A extends string> = A extends "/" ? "" : A;
type Paths<T, Base extends string> = T extends readonly (infer R)[]
	? R extends { path: infer P extends string }
		? R extends { redirectTo: unknown } | { loadChildren: unknown } | { path: "**" }
			? never
			: R extends { children: infer C }
				? Paths<C, Trim<Join<Base, P>>>
				: Join<Base, P>
		: never
	: never;
type ParamNames<P extends string> = P extends `${string}:${infer N}/${infer Rest}`
	? N | ParamNames<`/${Rest}`>
	: P extends `${string}:${infer N}`
		? N
		: never;
/**
 * The pages of an Angular route table written with `as const satisfies Routes`:
 * Angular publishes no route types of its own. Redirects, `**` and lazy tables (`loadChildren`, which has its own `RoutesOf`) are left out.
 */
export type RoutesOf<T> = { [P in Paths<T, "">]: { [N in ParamNames<P>]: string } };

type Source<P, D, L> = () => ({} extends P ? { params?: P } : { params: P }) &
	([D] extends [void] ? { data?: undefined } : { data: D | null | undefined }) & {
		search?: Record<string, string>;
		locale?: L | undefined;
	};
type SourceArgs<P, D, L> =
	{} extends ReturnType<Source<P, D, L>> ? [source?: Source<P, D, L>] : [source: Source<P, D, L>];
/** What a page gains here. */
export interface Extras<P, D, L = string> {
	/** Call it in a constructor or field initializer. It follows the signals the function reads. */
	useSeo: (...args: SourceArgs<P, D, L>) => void;
}
export interface Native extends NativeBase {
	type: Extras<this["params"], this["data"], this["locale"]>;
}

const MARK = "data-anyseo";
/** Replaces the head the previous page wrote. The mark also finds what the server rendered. */
export function write(document: Document, title: Title, meta: Meta, head: Resolved) {
	title.setTitle(head.title);
	if (head.locale) document.documentElement.lang = head.locale;
	const { head: root } = document;
	for (const old of Array.from(root.querySelectorAll(`[${MARK}]`))) old.remove();
	const written: Element[] = [];
	// The template may hold defaults for the same tags: one page, one description.
	for (const tag of head.tags) {
		if (tag.tag === "title") continue;
		const element = document.createElement(tag.tag === "jsonld" ? "script" : tag.tag);
		if (tag.tag === "jsonld") {
			element.setAttribute("type", "application/ld+json");
			element.textContent = jsonLd(tag.json);
		} else {
			const [key, value] = Object.entries(tag.attrs)[0] as [string, string];
			if (tag.tag === "meta") meta.removeTag(`${key}="${value}"`);
			for (const [name, content] of Object.entries(tag.attrs)) element.setAttribute(name, content);
		}
		element.setAttribute(MARK, "");
		written.push(root.appendChild(element));
	}
	return written;
}

export function defineSite<const L extends string = never>(config: SiteConfig<L>): Site<RouteMap, L, Native> {
	return createSite<RouteMap, L, Native>(config, (page: AnyPage) => ({
		useSeo(source: () => object = () => ({})) {
			const document = inject(DOCUMENT);
			const title = inject(Title);
			const meta = inject(Meta);
			let head: Resolved | undefined;
			let written: Element[] = [];
			effect(() => {
				head = resolveOr(page, source(), config.name);
				written = write(document, title, meta, head);
			});
			// The next page may have no SEO of its own, and must not keep this one's canonical or noindex.
			inject(DestroyRef).onDestroy(() => {
				for (const element of written) element.remove();
				if (head && title.getTitle() === head.title) title.setTitle(config.name);
			});
		},
	}));
}
