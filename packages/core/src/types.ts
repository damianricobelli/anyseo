import type { SchemaNode } from "./schema";

export type Url = `https://${string}` | `http://${string}`;
export type Path = `/${string}`;

/** Route parameters the library reads as the language when the site declares `locales`. */
export type LocaleKey = "locale" | "lang";

/** The route map before any router is registered: any path goes, and its pattern types the parameters. */
export type AnyRoutes = { [K in Path]: unknown };
type Unknown<R> = Path extends keyof R ? true : false;
/** `[id=int]` is `id`. */
type Name<N extends string> = N extends `${infer K}=${string}` ? K : N;
type Many = string | readonly string[];
type Segment<S extends string> = S extends "$"
	? { _splat: string }
	: S extends "*"
		? { "*": Many }
		: S extends `(${string})`
			? {}
			: S extends `[[...${infer N}]]`
				? { [K in N]?: Many }
				: S extends `[[${infer N}]]` | `{-$${infer N}}`
					? { [K in Name<N>]?: string }
					: S extends `[...${infer N}]`
						? { [K in N]: Many }
						: S extends `:${infer N}(${string})${"?" | "*"}` | `:${infer N}${"?" | "*"}`
							? { [K in N]?: S extends `${string}*` ? Many : string }
							: S extends `:${infer N}+`
								? { [K in N]: Many }
								: S extends `$${infer N}`
									? { [K in N]: string }
									: Inside<S>;
/** A parameter alone, or next to text or to another one: `post-[id]`, `[a]-[b]`, `{$name}.txt`, `:id(\\d+)`. */
type Inside<S extends string> = S extends `${string}[${infer N}]${infer Rest}`
	? { [K in Name<N>]: string } & Inside<Rest>
	: S extends `${string}{$${infer N}}${infer Rest}`
		? { [K in N]: string } & Inside<Rest>
		: S extends `${string}:${infer N}(${string})${infer Rest}`
			? { [K in N]: string } & Inside<Rest>
			: S extends `${string}:${infer N}`
				? { [K in N]: string }
				: {};
type Pattern<P extends string> = P extends `${infer S}/${infer Rest}` ? Segment<S> & Pattern<Rest> : Segment<P>;
type Flat<T> = { [K in keyof T]: T[K] };
export type ParamsOf<R, K extends keyof R> =
	Unknown<R> extends true ? (K extends string ? Flat<Pattern<K>> : never) : R[K];

type NoLocale<P> = { [K in keyof P as K extends LocaleKey ? never : K]: P[K] };
/** The parameters that make a page need a list: all of them, minus the language of a localized site. */
export type ListParams<P, L extends string> = [L] extends [never] ? P : NoLocale<P>;
export type IsDynamic<P> = string extends keyof P ? false : [keyof P] extends [never] ? false : true;
type Args<P, L extends string> = {} extends P ? [params?: P, locale?: L] : [params: P, locale?: L];

export interface Image {
	url: Url | Path;
	alt: string;
	width?: number;
	height?: number;
}

/** What search may show of a page. Without it, each search engine decides. */
export interface Preview {
	/** `large` lets Google use the whole image, which Discover asks for. */
	image?: "large" | "standard" | "none" | undefined;
	/** The longest text, in characters. `false` shows none. */
	snippet?: number | false | undefined;
	/** The longest piece of a video, in seconds. */
	video?: number | undefined;
}
interface Shared {
	title: string | { absolute: string };
	image?: Image | undefined;
	type?: "website" | "article" | "profile" | "book" | undefined;
	/** What search may show of the page. Each part replaces the site's own. */
	preview?: Preview | undefined;
	/** JSON-LD. Use the builders of `@anyseo/core/schema`, typed after what Google requires. */
	schema?: readonly SchemaNode[] | undefined;
	/** Any other `<meta>`, by name. `article:author` and the like go in `property`. */
	other?: Readonly<Record<string, string>> | undefined;
}
export interface Indexable extends Shared {
	index?: true | undefined;
	description: string;
	/** Only when another URL is the main version of this content. The default is the page's own URL. */
	canonical?: Url | undefined;
}
export interface NoIndex extends Shared {
	index: false;
	description?: string | undefined;
	canonical?: undefined;
}
export type Meta = Indexable | NoIndex;

/** What inference starts from. `Check` then explains what is wrong in words instead of a union mismatch. */
export interface LooseMeta extends Omit<Shared, "title"> {
	title?: Shared["title"] | null;
	description?: string | null;
	index?: boolean | undefined;
	canonical?: Url | undefined;
}

type Known = keyof LooseMeta;
type Empty<T> = undefined extends T ? true : null extends T ? true : false;
type Field<M, K extends string> = K extends keyof M
	? {} extends Pick<M, K>
		? `${K} can be empty: add a fallback, or return index: false`
		: Empty<M[K]> extends true
			? `${K} can be empty: add a fallback, or return index: false`
			: never
	: `${K} is missing: add it, or return index: false`;
type Problem<M> = M extends unknown
	?
			| { [K in Exclude<keyof M, Known> & string]: `Unknown property: ${K}` }[Exclude<keyof M, Known> & string]
			| (M extends { index: false }
					?
							| (M extends { title: infer T }
									? Empty<T> extends true
										? `title can be empty: add a fallback`
										: never
									: `title is missing: every page needs one`)
							| (M extends { canonical: Url } ? `canonical has no effect with index: false` : never)
					: Field<M, "title"> | Field<M, "description">)
	: never;
/** Turns every problem into a property the object lacks, so the message is what the editor shows. */
export type Check<M> = [Problem<M>] extends [never] ? unknown : { [K in Problem<M>]: never };

export interface Context<P, L extends string, S extends string> {
	params: P;
	/** The page's own URL, which is also its default canonical. */
	url: Url;
	locale: [L] extends [never] ? undefined : L;
	/** Only the query parameters declared in `search`. */
	search: Partial<Record<S, string>>;
}

/**
 * The same page in other languages: its parameters there, a path, or `false` when it has no translation.
 * With `localize`, the path is a route's own, without the language: `localize` writes the address.
 * With parameters, every language has to be there: this page's own do not serve for another one.
 */
export type Alternates<P, L extends string> = Partial<Record<L, Path | false>> | Record<L, NoLocale<P> | Path | false>;

/*
 * The object and the function infer apart (T and M). Sharing one parameter works
 * in TypeScript 7, but 5 and 6 then infer the function itself as the object.
 */
export interface PageDefinition<P, D, L extends string, S extends string, M, T> {
	meta: ((data: D, context: Context<P, L, S>) => M & Check<M>) | (T & Check<T>);
	/** Query parameters that create a distinct page, like `page`. Any other never reaches the canonical. */
	search?: readonly S[];
	alternates?: Alternates<P, L> | ((data: D, context: Context<P, L, S>) => Alternates<P, L>);
	lastmod?: Date | string;
}

export type Tag =
	| { tag: "title"; text: string }
	| { tag: "meta"; attrs: { name: string; content: string } | { property: string; content: string } }
	| { tag: "link"; attrs: { rel: "canonical" | "alternate"; href: string; hreflang?: string } }
	| { tag: "jsonld"; json: Record<string, unknown> };

export interface Resolved {
	/** The final `<title>`, with the site's template applied. */
	title: string;
	/** The title without the template, as social cards show it. */
	heading: string;
	description?: string;
	url: Url;
	/** Absent when the page is not indexable. */
	canonical?: Url;
	indexable: boolean;
	image?: Image & { url: Url };
	/** The page's own images: the one it shares and those of its structured data. The site's default is not one. */
	images: Url[];
	/** The language of the page, for `<html lang>`. Absent when the site declares none. */
	locale?: string;
	/** hreflang → URL, with `x-default`. Empty unless the page is localized. */
	languages: Record<string, string>;
	/** Everything above as tags, ready for any head manager. */
	tags: Tag[];
}

type Need<K extends string, T, On> = On extends true ? { [X in K]: T } : {};
type Is<D> = [D] extends [void] ? false : true;
export type Input<P, D, S extends string = string, L extends string = string> = ({} extends P
	? { params?: P }
	: { params: P }) &
	Need<"data", D, Is<D>> & {
		search?: Partial<Record<S, string>>;
		/** The language to read the page in, when its route does not say it. The default is the site's `locale()`. */
		locale?: L | undefined;
	};
export type InputArgs<P, D, S extends string, L extends string = string> =
	{} extends Input<P, D, S, L> ? [input?: Input<P, D, S, L>] : [input: Input<P, D, S, L>];

type MaybePromise<T> = T | Promise<T>;
/**
 * One page of a list. A page whose `meta` reads data needs it here too, to know
 * whether it is indexable. `indexed: true` states it without loading the data.
 */
export type Entry<P, D, L extends string> = {
	/** Leave the language out to list every language at once. */
	params: ListParams<P, L> & Partial<Pick<P, keyof P & LocaleKey>>;
	/** The only language of this entry, when its route does not say it. Without it, every language is listed. */
	locale?: L;
	lastmod?: Date | string;
} & (Is<D> extends true
	? { data: D; indexed?: undefined } | { data?: undefined; indexed: true }
	: { data?: undefined });

export interface Listed<K extends string = string> {
	readonly route: K;
	readonly listed: true;
	/** @internal */
	readonly page: AnyPage;
	/** @internal */
	readonly entries: false | (() => MaybePromise<readonly unknown[]>);
}

export interface Page<K extends string, P, D, L extends string, S extends string> {
	readonly route: K;
	/** @internal */
	readonly definition: PageDefinition<any, any, string, string, any, any>;
	/** Type-level only: whether the page needs `.list()`, for its parameters or for the data its `meta` reads. */
	readonly dynamic: true extends IsDynamic<ListParams<P, L>> | Is<D> ? true : false;
	/** The absolute URL, in the language being read or in the one you ask for. The canonical comes from this same function. */
	url(...args: Args<P, L>): Url;
	/** The path, for links. */
	path(...args: Args<P, L>): Path;
	/** The head as data. Pure: use it in tests, scripts and servers. */
	resolve(...args: InputArgs<P, D, S, L>): Resolved;
	/**
	 * Every URL of a dynamic page. Call it in a server-only file: that keeps your
	 * database out of the browser bundle. `false` leaves the page out on purpose.
	 */
	list(entries: false | (() => MaybePromise<readonly Entry<P, D, L>[]>)): Listed<K>;
}

/** A page with its generics erased, for lists of different pages. */
export interface AnyPage {
	readonly route: string;
	readonly definition: PageDefinition<any, any, string, string, any, any>;
	url(params?: any, locale?: any): Url;
	path(params?: any, locale?: any): Path;
	resolve(input?: any): Resolved;
}

export interface Defaults {
	/** Applied to every title, like `(page) => `${page} · Acme``. `{ absolute }` skips it. */
	title?: (page: string) => string;
	image?: Image;
	type?: Shared["type"];
	/** What search may show of every page, like `{ image: "large" }`. */
	preview?: Preview;
}
export interface SiteConfig<L extends string = never> extends Defaults {
	/** Always from configuration, never from the Host header. If the site lives in a folder, include it: `https://acme.com/shop`. */
	url: Url;
	name: string;
	/** Set it like your framework's own option, so every URL is the one it serves. */
	trailingSlash?: boolean;
	/** `false` marks every page noindex and empties the sitemap. For previews. */
	indexable?: boolean;
	locales?: readonly L[];
	defaultLocale?: NoInfer<L>;
	/**
	 * The language being read, for routes that do not have it as a parameter: a middleware or the router
	 * takes it out of the URL. Called on every read, so it can follow the request or a signal.
	 */
	locale?(): NoInfer<L>;
	/**
	 * How the address of a page is written in each language: a prefix, a domain, a translated path. It gets
	 * the address with no language in it, and what it returns is used as it is, final slash included.
	 */
	localize?(url: Url, locale: NoInfer<L>): string | URL;
	/** `og:locale` of a language, like `{ es: "es_MX" }`. The default is its main country: `es_ES`. */
	ogLocale?: Partial<Record<NoInfer<L>, `${string}_${string}`>>;
	/** The site's account on X, like `@acme`. */
	twitter?: `@${string}`;
}

export interface RobotsRule {
	userAgent: string | readonly string[];
	allow?: readonly Path[];
	disallow?: readonly Path[];
}
export interface AppOptions<I extends string> {
	/** Routes without SEO on purpose. Typed: a route that no longer exists does not compile. */
	ignore?: readonly I[];
	/** `false` leaves the images out of the sitemap, for those drawn when someone asks for them. */
	images?: boolean;
	robots?: { allow?: readonly Path[]; disallow?: readonly Path[]; rules?: readonly RobotsRule[] };
}

export interface SitemapEntry {
	/** Absolute URL. */
	loc: Url;
	path: Path;
	route: string;
	lastmod?: string;
	languages: Record<string, string>;
	/** What the sitemap lists as images of the page. */
	images: Url[];
	/** Absent when the entry was listed with `indexed: true`. */
	head?: Resolved;
}
export interface App {
	/** Every indexable URL, once. Feed it to any sitemap generator. */
	entries(): Promise<SitemapEntry[]>;
	/** Every listed page with its head, indexable or not. */
	pages(): Promise<SitemapEntry[]>;
	/** The XML. Past 50,000 URLs, without a number it is the index and each number is one part. */
	sitemap(part?: number): Promise<string>;
	robots(): string;
	/** Answers /sitemap.xml, /sitemap-N.xml and /robots.txt. 404 for the rest. Takes the path alone where reading the request is not allowed. */
	fetch(request: Request | Path): Promise<Response>;
}

type Listable<R> = { readonly route: keyof R & string; readonly dynamic?: boolean; readonly listed?: true };
type Gap<R, T extends readonly Listable<R>[], I> = (Unknown<R> extends true
	? {}
	: {
			[K in Exclude<keyof R & string, T[number]["route"] | I> as `Route without SEO: ${K}`]: never;
		}) & { [X in Extract<T[number], { dynamic: true }> as `Missing .list() for: ${X["route"]}`]: never };

/** Each binding says what a page gains: `type` reads the page's `params`, `data` and `locale` from `this`. */
export interface Native {
	params: unknown;
	data: unknown;
	/** The site's languages. `never` when it declares none. */
	locale: unknown;
	type: unknown;
}
type Apply<N extends Native, P, D, L> = (N & { params: P; data: D; locale: L })["type"];

export interface Site<R, L extends string, N extends Native> {
	readonly config: SiteConfig<L>;
	/** Define a page once. `route` is one of your router's own routes. */
	page<
		const K extends keyof R & string,
		const T extends LooseMeta = LooseMeta,
		const M extends LooseMeta = LooseMeta,
		D = void,
		const S extends string = never,
	>(
		route: K,
		definition: PageDefinition<ParamsOf<R, K>, D, L, S, M, T>,
	): Page<K, ParamsOf<R, K>, D, L, S> & Apply<N, ParamsOf<R, K>, D, L>;
	/** The same site with other defaults, for a section. */
	extend(defaults: Defaults): Site<R, L, N>;
	/** Join every page. A route of your router that is not here does not compile. */
	app<const T extends readonly Listable<R>[], const I extends keyof R & string = never>(
		pages: T & (keyof Gap<R, T, I> extends never ? unknown : Gap<R, T, I>),
		options?: AppOptions<I>,
	): App;
}
