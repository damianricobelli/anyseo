import { audit, type Found, type RuleName, readHead } from "@anyseo/cli/engine";
import type { Mistake } from "./frameworks";

const at = (path: string) => `https://acme.com${path === "/" ? "" : path}`;
const PAGES: Record<string, { title: string; description: string; name: string }> = {
	"/": { name: "Home", title: "Acme", description: "Chairs that last." },
	"/chair": { name: "The chair", title: "The Oak chair", description: "Solid oak." },
	"/about": { name: "About", title: "About", description: "Who makes the chairs." },
	"/en/guide": { name: "Guide", title: "Guide", description: "How to look after your chair." },
	"/es/guide": { name: "Guía", title: "Guía", description: "Cómo cuidar tu silla." },
	"/blog/secret": { name: "A draft post", title: "Not yet", description: "" },
};
export const NAMES: Record<string, string> = {
	...Object.fromEntries(Object.entries(PAGES).map(([path, page]) => [path, page.name])),
	"/old": "An old address, moved to About",
};

/** Which rule finds each mistake. */
export const FOUND_BY: Partial<Record<RuleName, Mistake>> = {
	"missing-title": "no-metadata",
	"missing-description": "no-metadata",
	"missing-social": "no-metadata",
	"invalid-structured-data": "incomplete-product",
	"noindex-in-sitemap": "draft-in-sitemap",
	"missing-from-sitemap": "forgotten-page",
	"not-reciprocal": "one-way-translation",
	"redirect-in-sitemap": "redirect-in-sitemap",
};

/** A shop of seven addresses with the mistakes you ask for, as HTML, and what `anyseo check` says of it. */
export function inspect(mistakes: ReadonlySet<Mistake>) {
	const has = (mistake: Mistake) => mistakes.has(mistake);
	const pages: Found[] = Object.entries(PAGES).map(([path, page]) => {
		const empty = path === "/about" && has("no-metadata");
		const languages =
			path === "/en/guide"
				? ["en", "es"]
				: path === "/es/guide"
					? has("one-way-translation")
						? ["es"]
						: ["en", "es"]
					: [];
		const offer = has("incomplete-product") ? {} : { offers: { "@type": "Offer", price: 290, priceCurrency: "USD" } };
		const html = [
			!empty && `<title>${page.title}</title><meta property="og:title" content="${page.title}">`,
			!empty && page.description && `<meta name="description" content="${page.description}">`,
			path === "/blog/secret" ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${at(path)}">`,
			...languages.map((lang) => `<link rel="alternate" hreflang="${lang}" href="${at(`/${lang}/guide`)}">`),
			path === "/chair" &&
				`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: page.title, ...offer })}</script>`,
		];
		return { path, status: 200, head: readHead(html.filter(Boolean).join("")) };
	});
	pages.push({ path: "/old", status: 308, redirect: "/about" });
	const sitemap = [
		"/",
		"/about",
		"/en/guide",
		"/es/guide",
		...(has("forgotten-page") ? [] : ["/chair"]),
		...(has("draft-in-sitemap") ? ["/blog/secret"] : []),
		...(has("redirect-in-sitemap") ? ["/old"] : []),
	];
	return { sitemap, ...audit({ pages, sitemap, robots: { allow: [], disallow: [] }, partial: false }) };
}
