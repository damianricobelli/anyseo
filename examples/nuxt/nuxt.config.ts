export default defineNuxtConfig({
	modules: ["@nuxtjs/seo", "@anyseo/nuxt/module"],
	site: { url: "https://acme.com", name: "Acme" },
	app: { baseURL: process.env.EXAMPLE_BASE },
	ogImage: { enabled: false },
	// It would install a service worker in the docs, where this example runs.
	skewProtection: { enabled: false },
	compatibilityDate: "2026-12-01",
	telemetry: false,
	nitro: {
		prerender: {
			crawlLinks: true, // robots.txt only exists at the root of a domain.
			routes: ["/", "/sitemap.xml", ...(process.env.EXAMPLE_BASE ? [] : ["/robots.txt"])],
		},
	},
});
