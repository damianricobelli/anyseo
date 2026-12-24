import { defineSite, product, toHtml } from "@anyseo/core";

export interface Draft {
	title: string;
	description: string;
	price: number;
	described: boolean;
	indexed: boolean;
	/** The codes of its languages. The first one is the default. */
	languages: string[];
}
export const DRAFT: Draft = {
	title: "The Oak chair",
	description: "Solid oak. Made to be repaired, not replaced.",
	price: 290,
	described: true,
	indexed: true,
	languages: ["en", "es", "ja"],
};

/** Some to choose from. The library takes any code, and any number of them. */
export const LANGUAGES = {
	en: "English",
	es: "Spanish",
	pt: "Portuguese",
	fr: "French",
	de: "German",
	ja: "Japanese",
	ar: "Arabic",
};

/** The real library: the same call on the server, for the first HTML, and in the browser. */
export function preview(route: string, draft: Draft) {
	const { title, description, indexed, languages } = draft;
	const site = defineSite({
		url: "https://acme.com",
		name: "Acme",
		title: (page) => `${page} · Acme`,
		locales: languages,
		defaultLocale: "en",
	});
	const price = draft.price || 1;
	const chair = site.page(route as "/[locale]/chair", {
		meta: (_: void) => {
			const schema = [product({ name: title, offers: { price, currency: "USD", availability: "InStock" } })];
			return indexed ? { title, description, schema } : { index: false, title, schema };
		},
	});
	const head = chair.resolve({ params: { locale: "en" } });
	const urls = languages.map((locale) => chair.resolve({ params: { locale } }).url);
	const listed = indexed ? urls : [];
	const links =
		urls.length > 1
			? languages.map((lang, i) => `\n  <xhtml:link rel="alternate" hreflang="${lang}" href="${urls[i]}"/>`)
			: [];
	return {
		title: head.title,
		social: title,
		description: head.description,
		url: head.url,
		indexable: head.indexable,
		// The tags for social networks have a tab of their own.
		head: toHtml(head)
			.split("\n")
			.filter((line) => !/"(og|twitter):/.test(line))
			.join("\n"),
		sitemap: listed.length
			? listed.map((loc) => `<url>\n  <loc>${loc}</loc>${links.join("")}\n</url>`).join("\n")
			: "<!-- The page is not listed, in any language. -->",
	};
}
