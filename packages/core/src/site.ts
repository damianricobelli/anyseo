import { createApp, LOCALE_KEYS } from "./app";
import { fail } from "./dev";
import { build, hasKey, under, withLocale } from "./path";
import type {
	AnyPage,
	Defaults,
	LooseMeta,
	Meta,
	Native,
	Path,
	Preview,
	Resolved,
	Site,
	SiteConfig,
	Tag,
	Url,
} from "./types";

type Loose = Record<string, any>;

/** One tag for everything: a second one would only repeat it. */
function robotsOf(indexable: boolean, { image, snippet, video }: Preview, other?: string) {
	const shown = indexable && [
		image && `max-image-preview:${image}`,
		snippet === false ? "nosnippet" : snippet !== undefined && `max-snippet:${snippet}`,
		video !== undefined && `max-video-preview:${video}`,
	];
	return [!indexable && "noindex", ...(shown || []), other].filter(Boolean).join(", ");
}

/** The images that structured data names, wherever it does: a product can have several. */
const imagesOf = (nodes: Meta["schema"]) =>
	(nodes ?? []).flatMap((node) => [node.image].flat()).filter((image) => typeof image === "string");

/** Drops what a caller may leave undefined, so no tag is ever written empty. */
function tagsOf(head: Omit<Resolved, "tags">, meta: Meta, config: SiteConfig<string>, locale?: string): Tag[] {
	const tags: Tag[] = [{ tag: "title", text: head.title }];
	const name = (key: string, content?: string) => content && tags.push({ tag: "meta", attrs: { name: key, content } });
	const property = (key: string, content?: string | number) =>
		content !== undefined &&
		content !== "" &&
		tags.push({ tag: "meta", attrs: { property: key, content: String(content) } });
	name("description", head.description);
	name("robots", robotsOf(head.indexable, { ...config.preview, ...meta.preview }, meta.other?.robots));
	if (head.canonical) tags.push({ tag: "link", attrs: { rel: "canonical", href: head.canonical } });
	for (const [hreflang, href] of Object.entries(head.languages)) {
		tags.push({ tag: "link", attrs: { rel: "alternate", hreflang, href } });
	}
	property("og:title", head.heading);
	property("og:description", head.description);
	property("og:type", meta.type ?? config.type ?? "website");
	property("og:url", head.canonical ?? head.url);
	property("og:site_name", config.name);
	property("og:locale", locale?.replace("-", "_"));
	if (head.image) {
		property("og:image", head.image.url);
		property("og:image:alt", head.image.alt);
		property("og:image:width", head.image.width);
		property("og:image:height", head.image.height);
	}
	name("twitter:card", head.image ? "summary_large_image" : "summary");
	name("twitter:site", config.twitter);
	// Open Graph and its types go in `property`. Everything else, in `name`.
	for (const [key, content] of Object.entries(meta.other ?? {}))
		if (key !== "robots")
			(/^(og|fb|article|book|profile|product|video|music):/.test(key) ? property : name)(key, content);
	for (const node of meta.schema ?? [])
		tags.push({ tag: "jsonld", json: { "@context": "https://schema.org", ...node } });
	return tags;
}

/**
 * For binding authors. `R` maps the router's routes to their parameters, `N`
 * says what a page gains, and `native` adds it.
 */
export function createSite<R, L extends string = never, N extends Native = Native>(
	config: SiteConfig<L>,
	native: (page: AnyPage) => object = () => ({}),
): Site<R, L, N> {
	const site = config as unknown as SiteConfig<string>;
	if (!URL.canParse(site.url)) fail("SEO106", `The site url "${site.url}" is not absolute.`);
	const absolute = (path: string) => (/^https?:/.test(path) ? path : under(site.url, path)) as Url;
	const slash = (path: string) => (site.trailingSlash && !/\/$|\.\w+$/.test(path) ? `${path}/` : path);

	function page(route: string, definition: Loose): AnyPage {
		const locales = site.locales ?? [];
		const localeKey = locales.length ? hasKey(route, LOCALE_KEYS) : undefined;
		const path = (params?: Loose) => slash(build(route, params)) as Path;
		const url = (params?: Loose) => absolute(path(params));
		const self: AnyPage & { list: unknown } = {
			route,
			definition: definition as AnyPage["definition"],
			url,
			path,
			list: (entries: unknown) => ({ route, listed: true, page: self, entries }),
			resolve(input: Loose = {}) {
				const params = input.params ?? {};
				const address = new URL(url(params));
				const search: Record<string, string> = {};
				for (const key of definition.search ?? []) {
					const value = input.search?.[key];
					if (value == null || value === "") continue;
					search[key] = String(value);
					address.searchParams.set(key, String(value));
				}
				const own = address.href as Url;
				const find = (locale?: string): Loose | undefined =>
					typeof definition.alternates === "function"
						? definition.alternates(input.data, { params, url: own, locale, search })
						: definition.alternates;
				let locale: string | undefined = (localeKey && params[localeKey]) ?? site.defaultLocale;
				const others = find(locale);
				// With a route per language, the page speaks the one whose path is its own.
				if (!localeKey && others)
					locale =
						locales.find((lang) => typeof others[lang] === "string" && absolute(slash(others[lang])) === url(params)) ??
						locale;
				const context = { params, url: own, locale, search };
				const meta = (typeof definition.meta === "function"
					? definition.meta(input.data, context)
					: definition.meta) as LooseMeta as Meta;
				const indexable = meta.index !== false && site.indexable !== false;
				const heading = typeof meta.title === "string" ? meta.title : meta.title.absolute;
				const main =
					meta.canonical && URL.canParse(meta.canonical) ? (new URL(meta.canonical).href as Url) : meta.canonical;
				const canonical = indexable ? (main ?? own) : undefined;
				const image = meta.image ?? site.image;

				const languages: Record<string, string> = {};
				if (indexable && canonical === own && locales.length && (localeKey || others)) {
					// Parameters for one language and nothing for another would give it the address of a page that is not there.
					const changes = localeKey && locales.some((lang) => others?.[lang] && typeof others[lang] === "object");
					for (const lang of locales) {
						const there = others?.[lang];
						if (changes && there === undefined)
							fail(
								"SEO107",
								`The alternates of ${route} have parameters for some languages and nothing for "${lang}".`,
							);
						if (lang === locale) languages[lang] = own;
						else if (typeof there === "string") languages[lang] = absolute(slash(there));
						else if (there !== false && localeKey)
							languages[lang] = url(withLocale(route, { ...params, ...there }, localeKey, lang, site.defaultLocale));
					}
					const first = site.defaultLocale && languages[site.defaultLocale];
					if (Object.keys(languages).length < 2) for (const lang in languages) delete languages[lang];
					else if (first) languages["x-default"] = first;
				}
				const head = {
					title: typeof meta.title === "string" ? (site.title?.(meta.title) ?? meta.title) : heading,
					heading,
					description: meta.description || undefined,
					url: own,
					canonical,
					indexable,
					image: image && { ...image, url: absolute(image.url) },
					images: [
						...new Set(
							[...(meta.image ? [meta.image.url] : []), ...imagesOf(meta.schema)].flatMap((href) =>
								URL.canParse(absolute(href)) ? (new URL(absolute(href)).href as Url) : [],
							),
						),
					],
					...(locale && { locale }),
					languages,
				};
				return { ...head, tags: tagsOf(head, meta, site, localeKey || others ? locale : undefined) };
			},
		};
		return Object.assign(self, native(self));
	}
	return {
		config,
		page,
		extend: (defaults: Defaults) => createSite({ ...config, ...defaults }, native),
		app: (pages: readonly AnyPage[], options = {}) => createApp(site, pages, options),
	} as unknown as Site<R, L, N>;
}

/**
 * The head while data is on its way, or after a not-found: the site's name and
 * nothing else. Never `noindex`, which Google may obey before your data arrives.
 */
export function resolveOr(
	page: AnyPage,
	input: { params?: unknown; data?: unknown; search?: unknown },
	name: string,
): Resolved {
	try {
		return page.resolve(input);
	} catch (error) {
		if (input.data != null) throw error;
		const url = page.url(input.params);
		return {
			title: name,
			heading: name,
			url,
			indexable: true,
			images: [],
			languages: {},
			tags: [{ tag: "title", text: name }],
		};
	}
}
