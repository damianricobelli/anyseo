export default defineNuxtConfig({
	modules: ["@nuxtjs/seo"],
	site: { url: "https://acme.com", name: "Acme" },
	// When it prerenders, Nuxt SEO finds the pages by itself.
	sitemap: { sources: process.env.PRERENDER ? [] : ["/api/__sitemap__/urls"] },
	routeRules: { "/old": { redirect: { to: "/about", statusCode: 301 } } },
	ogImage: { enabled: false },
	nitro: { prerender: { crawlLinks: true, routes: process.env.PRERENDER ? ["/", "/old", "/sitemap.xml"] : [] } },
	compatibilityDate: "2026-12-01",
	telemetry: false,
});
