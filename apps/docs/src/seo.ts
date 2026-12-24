import { breadcrumbs, defineSite, raw, webSite } from "@anyseo/astro";

const URL = "https://anyseo.vercel.app";
const REPOSITORY = "https://github.com/damianricobelli/anyseo";

export const site = defineSite({
	url: URL,
	name: "anyseo",
	title: (page) => `${page} · anyseo`,
	image: { url: "/og.png", alt: "anyseo: your routes are typed, now your SEO is too", width: 1200, height: 630 },
	trailingSlash: true,
	preview: { image: "large" },
});

export const home = site.page("/", {
	meta: {
		title: { absolute: "anyseo: typed SEO for any framework" },
		description:
			"Typed meta tags, hreflang, JSON-LD and sitemap for Next.js, Nuxt, TanStack, SvelteKit, Astro and more. A route without SEO does not compile.",
		schema: [
			// The name Google shows for the site.
			webSite({ name: "anyseo", url: `${URL}/` }),
			raw({
				"@type": "SoftwareSourceCode",
				name: "anyseo",
				description: "A typed, framework-agnostic SEO library for TypeScript.",
				url: `${URL}/`,
				codeRepository: REPOSITORY,
				programmingLanguage: "TypeScript",
				license: `${REPOSITORY}/blob/main/LICENSE`,
			}),
		],
	},
});
export const audit = site.page("/audit", {
	meta: {
		title: "SEO mistakes that eight frameworks let through",
		description:
			"The same site with the same six SEO mistakes, built in Next.js, Nuxt, TanStack, React Router, SvelteKit, Astro, Angular and Vue. See which ones build with no warning.",
	},
});
export const docsHome = site.page("/docs", {
	meta: {
		title: "SEO docs for your framework",
		description:
			"Choose Next.js, Nuxt, TanStack, React Router, SvelteKit, Astro, Angular or Vue. Each one has its own docs, with its own code.",
	},
});
interface Doc {
	title: string;
	description: string;
	search?: string;
	/** The framework's name and the address of its introduction. */
	framework: string;
	home: string;
	/** Where its address starts, after the version: `next`, `core`. */
	scope: string;
}
export const docs = site.page("/docs/[...slug]", {
	meta: ({ title, description, search, framework, home, scope }: Doc, { url }) => {
		const introduction = `${URL}/docs/${home}/`;
		return {
			title: search ?? title,
			description,
			type: "article",
			image: { url: `/og/${scope}.png`, alt: `anyseo: typed SEO for ${framework}`, width: 1200, height: 630 },
			schema: [
				breadcrumbs([
					{ name: "Docs", url: `${URL}/docs/` },
					{ name: framework, url: introduction },
					...(url === introduction ? [] : [{ name: title, url }]),
				]),
			],
		};
	},
});
