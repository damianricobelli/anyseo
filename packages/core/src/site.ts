import { createApp, LOCALE_KEYS } from "./app";
import { fail } from "./dev";
import { build, hasKey, withLocale } from "./path";
import type { AnyPage, Defaults, LooseMeta, Meta, Native, Path, Resolved, Site, SiteConfig, Tag, Url } from "./types";

type Loose = Record<string, any>;

/** Drops what a caller may leave undefined, so no tag is ever written empty. */
function tagsOf(head: Omit<Resolved, "tags">, meta: Meta, config: SiteConfig<string>, locale?: string): Tag[] {
	const tags: Tag[] = [{ tag: "title", text: head.title }];
	const name = (key: string, content?: string) => content && tags.push({ tag: "meta", attrs: { name: key, content } });
	const property = (key: string, content?: string | number) =>
		content !== undefined &&
		content !== "" &&
		tags.push({ tag: "meta", attrs: { property: key, content: String(content) } });
	name("description", head.description);
	if (!head.indexable) name("robots", "noindex");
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
	for (const [key, content] of Object.entries(meta.other ?? {})) name(key, content);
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
	const absolute = (path: string) => new URL(path, site.url).href as Url;
	const slash = (path: string) => (site.trailingSlash && !/\/$|\.\w+$/.test(path) ? `${path}/` : path);

	function page(route: string, definition: Loose): AnyPage {
		const localeKey = site.locales?.length ? hasKey(route, LOCALE_KEYS) : undefined;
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
				const locale: string | undefined = localeKey ? (params[localeKey] ?? site.defaultLocale) : site.defaultLocale;
				const address = new URL(url(params));
				const search: Record<string, string> = {};
				for (const key of definition.search ?? []) {
					const value = input.search?.[key];
					if (value == null || value === "") continue;
					search[key] = String(value);
					address.searchParams.set(key, String(value));
				}
				const own = address.href as Url;
				const context = { params, url: own, locale, search };
				const meta = (typeof definition.meta === "function"
					? definition.meta(input.data, context)
					: definition.meta) as LooseMeta as Meta;
				const indexable = meta.index !== false && site.indexable !== false;
				const heading = typeof meta.title === "string" ? meta.title : meta.title.absolute;
				const canonical = meta.index === false ? undefined : (meta.canonical ?? own);
				const image = meta.image ?? site.image;

				const languages: Record<string, string> = {};
				const others =
					typeof definition.alternates === "function"
						? definition.alternates(input.data, context)
						: definition.alternates;
				if (indexable && canonical === own && site.locales?.length && (localeKey || others)) {
					for (const lang of site.locales) {
						const there = others?.[lang];
						if (lang === locale) languages[lang] = own;
						else if (typeof there === "string") languages[lang] = absolute(slash(there));
						else if (there !== false && localeKey)
							languages[lang] = url(withLocale(route, { ...params, ...there }, localeKey, lang, site.defaultLocale));
					}
					const main = site.defaultLocale && languages[site.defaultLocale];
					if (Object.keys(languages).length < 2) for (const lang in languages) delete languages[lang];
					else if (main) languages["x-default"] = main;
				}
				const head = {
					title: typeof meta.title === "string" ? (site.title?.(meta.title) ?? meta.title) : heading,
					heading,
					description: meta.description || undefined,
					url: own,
					canonical,
					indexable,
					image: image && { ...image, url: absolute(image.url) },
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
		return { title: name, heading: name, url, indexable: true, languages: {}, tags: [{ tag: "title", text: name }] };
	}
}
