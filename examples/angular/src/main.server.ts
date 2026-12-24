import { mergeApplicationConfig } from "@angular/core";
import { type BootstrapContext, bootstrapApplication } from "@angular/platform-browser";
import { provideServerRendering, RenderMode, withRoutes } from "@angular/ssr";
import { posts } from "@examples/data";
import { App } from "./app/app";
import { config } from "./app/app.config";

const server = mergeApplicationConfig(config, {
	providers: [
		provideServerRendering(
			withRoutes([
				{
					path: "blog/:slug",
					renderMode: RenderMode.Prerender,
					getPrerenderParams: async () => posts.map(({ slug }) => ({ slug })),
				},
				{
					path: ":locale/guide",
					renderMode: RenderMode.Prerender,
					getPrerenderParams: async () => [{ locale: "en" }, { locale: "es" }],
				},
				{ path: "**", renderMode: RenderMode.Prerender },
			]),
		),
	],
});

export default (context: BootstrapContext) => bootstrapApplication(App, server, context);
