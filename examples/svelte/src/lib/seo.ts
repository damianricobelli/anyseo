import { defineSite, product } from "@anyseo/svelte";
import type { Post } from "@examples/data";

export const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	title: (page) => `${page} · Acme`,
	locales: ["en", "es"],
	defaultLocale: "en",
	trailingSlash: true,
});

export const home = site.page("/", { meta: { title: "Home", description: "Chairs that last." } });
export const about = site.page("/about", { meta: { title: "About", description: "Who makes the chairs." } });
export const chair = site.page("/chair", {
	meta: {
		title: "The chair",
		description: "One chair, made well.",
		schema: [product({ name: "The chair", offers: { price: 290, currency: "USD", availability: "InStock" } })],
	},
});
export const guide = site.page("/[locale]/guide", {
	meta: (_: void, { locale }) =>
		locale === "es"
			? { title: "Guía", description: "Cómo cuidar tu silla." }
			: { title: "Guide", description: "How to look after your chair." },
});
export const blogPost = site.page("/blog/[slug]", {
	meta: ({ post }: { post: Post }) =>
		post.draft
			? { index: false, title: post.title }
			: { title: post.title, description: post.excerpt, type: "article" },
});
