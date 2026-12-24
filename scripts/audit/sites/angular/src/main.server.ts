import { mergeApplicationConfig } from "@angular/core";
import { type BootstrapContext, bootstrapApplication } from "@angular/platform-browser";
import { provideServerRendering, RenderMode, withRoutes } from "@angular/ssr";
import { App, config } from "./app";

const server = mergeApplicationConfig(config, {
	providers: [
		provideServerRendering(
			withRoutes([
				{
					path: "blog/:slug",
					renderMode: RenderMode.Prerender,
					getPrerenderParams: async () => [{ slug: "hello" }, { slug: "secret" }],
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
