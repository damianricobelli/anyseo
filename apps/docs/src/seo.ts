import { breadcrumbs, defineSite } from "@anyseo/astro";

export const site = defineSite({
	url: "https://anyseo.dev",
	name: "anyseo",
	title: (page) => `${page} · anyseo`,
	image: { url: "/og.png", alt: "anyseo: your routes are typed, now your SEO is too", width: 1200, height: 630 },
	trailingSlash: true,
});

export const home = site.page("/", {
	meta: {
		title: { absolute: "anyseo: typed SEO for any framework" },
		description:
			"Define each page once. Its head, sitemap, translations and structured data come from it, and a route without SEO does not compile.",
	},
});
export const audit = site.page("/audit", {
	meta: {
		title: "What slips through in eight frameworks",
		description:
			"The same site with the same six SEO mistakes, built in Next.js, Nuxt, TanStack Start, React Router, SvelteKit, Astro, Angular and Vue.",
	},
});
export const docs = site.page("/docs/[...slug]", {
	meta: ({ title, description }: { title: string; description: string }, { url }) => ({
		title,
		description,
		type: "article",
		schema: [
			breadcrumbs([
				{ name: "Docs", url: "https://anyseo.dev/docs/start/" },
				{ name: title, url },
			]),
		],
	}),
});
