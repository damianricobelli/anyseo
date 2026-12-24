import { defineSite, product, toHtml } from "@anyseo/core";

export interface Draft {
	title: string;
	description: string;
	price: number;
	described: boolean;
	indexed: boolean;
	spanish: boolean;
}
export const DRAFT: Draft = {
	title: "The Oak chair",
	description: "Solid oak. Made to be repaired, not replaced.",
	price: 290,
	described: true,
	indexed: true,
	spanish: true,
};

const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	title: (page) => `${page} · Acme`,
	locales: ["en", "es"],
	defaultLocale: "en",
});

/** The real library: the same call on the server, for the first HTML, and in the browser. */
export function preview(route: string, draft: Draft) {
	const { title, description, indexed, spanish } = draft;
	const price = draft.price || 1;
	const chair = site.page(route as "/[locale]/chair", {
		meta: (_: void) => {
			const schema = [product({ name: title, offers: { price, currency: "USD", availability: "InStock" } })];
			return indexed ? { title, description, schema } : { index: false, title, schema };
		},
		...(!spanish && { alternates: { en: {}, es: false } as const }),
	});
	const head = chair.resolve({ params: { locale: "en" } });
	const { en, es } = head.languages as Partial<Record<string, string>>;
	const listed = !indexed ? [] : es ? [en, es] : [head.url];
	const links = es
		? Object.entries({ en, es }).map(
				([lang, href]) => `\n  <xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`,
			)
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
