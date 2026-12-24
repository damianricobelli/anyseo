import { useHead, useSeoMeta } from "@unhead/vue";
import { createHead } from "@unhead/vue/client";
import { createApp, h } from "vue";
import { createRouter, createWebHistory, RouterView, useRoute } from "vue-router";

const page = (title: string, setup: () => void = () => {}) => ({ setup: () => (setup(), () => h("h1", title)) });
const routes = [
	{ path: "/", component: page("Home", () => useSeoMeta({ title: "Home", description: "Chairs that last." })) },
	{ path: "/about", component: page("About") },
	{
		path: "/chair",
		component: page("The chair", () => {
			useSeoMeta({ title: "The chair", description: "One chair, made well." });
			useHead({
				script: [
					{
						type: "application/ld+json",
						innerHTML: JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: "The chair" }),
					},
				],
			});
		}),
	},
	{
		path: "/:locale/guide",
		component: page("Guide", () => {
			const en = useRoute().params.locale === "en";
			useSeoMeta({ title: en ? "Guide" : "Guía", description: en ? "Look after your chair." : "Cuida tu silla." });
			if (en) useHead({ link: [{ rel: "alternate", hreflang: "es", href: "https://acme.com/es/guide" }] });
		}),
	},
	{
		path: "/blog/:slug",
		component: page("Post", () => {
			const slug = String(useRoute().params.slug);
			useSeoMeta({ title: slug, description: `About ${slug}`, robots: slug === "secret" ? "noindex" : undefined });
		}),
	},
	{ path: "/old", redirect: "/about" },
];
createApp({
	setup: () => () => [
		h("nav", {
			innerHTML:
				'<a href="/about">About</a> <a href="/chair">Chair</a> <a href="/en/guide">Guide</a> <a href="/es/guide">Guía</a> <a href="/blog/hello">Hello</a> <a href="/blog/secret">Draft</a>',
		}),
		h(RouterView),
	],
})
	.use(createHead())
	.use(createRouter({ history: createWebHistory(), routes }))
	.mount("#app");
