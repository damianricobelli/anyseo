import {
	addServerHandler,
	addServerTemplate,
	addTypeTemplate,
	createResolver,
	defineNuxtModule,
	hasNuxtModule,
	useLogger,
} from "@nuxt/kit";
import type { NuxtModule } from "@nuxt/schema";

export interface ModuleOptions {
	/** The file that exports `app`. */
	app: string;
}

const module: NuxtModule<ModuleOptions> = defineNuxtModule<ModuleOptions>({
	meta: { name: "@anyseo/nuxt", configKey: "anyseo", compatibility: { nuxt: ">=4.0.0" } },
	defaults: { app: "~~/server/seo" },
	setup(options, nuxt) {
		const logger = useLogger("@anyseo/nuxt");
		// Pages take their routes from here, and Nuxt leaves it off by default.
		nuxt.options.experimental.typedPages ??= true;
		if (nuxt.options.experimental.typedPages === false) nuxt.options.experimental.typedPages = true;
		nuxt.options.build.transpile.push("@anyseo/nuxt", "@anyseo/vue", createResolver(import.meta.url).resolve("."));
		// Nuxt types its routes only for `app/`, and your pages are also read from `shared/` and `server/`.
		addTypeTemplate(
			{
				filename: "types/anyseo.d.ts",
				getContents: () => '/// <reference path="./typed-router.d.ts" />\nexport {};\n',
			},
			{ nuxt: true, nitro: true, shared: true },
		);

		// Nuxt compiles `shared/` once, for pages and for Nitro, where `nuxt/app` is off limits.
		// Unhead alone finds the same head during the render.
		const server = createResolver(import.meta.url).resolvePath("@anyseo/vue");
		nuxt.hook(
			"nitro:config" as never,
			(async (nitro: { alias?: Record<string, string> }) => {
				nitro.alias = { ...nitro.alias, "@anyseo/nuxt": await server };
			}) as never,
		);

		const file = createResolver(nuxt.options.rootDir).resolve(options.app.replace(/^~~\//, "./"));
		const serve = (body: string) =>
			`import { app } from ${JSON.stringify(file)}\nimport { defineEventHandler${body.includes("toWebRequest") ? ", toWebRequest" : ""} } from "h3"\n${body}`;

		if (hasNuxtModule("@nuxtjs/sitemap") || hasNuxtModule("@nuxtjs/seo")) {
			// Nuxt SEO keeps writing the XML and robots.txt. It lacked your data: this is it.
			const route = "/__anyseo__/urls";
			addServerTemplate({
				filename: "#anyseo/urls.mjs",
				getContents: () =>
					serve(
						`export default defineEventHandler(async () => (await app.entries()).map((entry) => ({ loc: entry.path, lastmod: entry.lastmod, alternatives: Object.entries(entry.languages).map(([hreflang, href]) => ({ hreflang, href })), images: (entry.head?.images ?? []).map((loc) => ({ loc })) })))`,
					),
			});
			addServerHandler({ route, handler: "#anyseo/urls.mjs" });
			const options = nuxt.options as { sitemap?: Record<string, unknown> };
			options.sitemap ??= {};
			const { sitemap } = options;
			sitemap.sources = [...((sitemap.sources as unknown[]) ?? []), route];
			// Its own list has every static page, noindex or not. Yours is complete, so only yours counts.
			sitemap.excludeAppSources = true;
			logger.info("Feeding your pages to Nuxt SEO's sitemap.");
			return;
		}
		addServerTemplate({
			filename: "#anyseo/fetch.mjs",
			getContents: () => serve(`export default defineEventHandler((event) => app.fetch(toWebRequest(event)))`),
		});
		for (const route of ["/sitemap.xml", "/robots.txt"]) addServerHandler({ route, handler: "#anyseo/fetch.mjs" });
	},
});
export default module;
