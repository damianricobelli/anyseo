import { defineSite } from "../index";

declare module "@tanstack/react-router" {
	interface FileRoutesByPath {
		"/": { fullPath: "/" };
		"/privacy": { fullPath: "/privacy" };
		"/blog/$slug": { fullPath: "/blog/$slug" };
	}
}

// The router takes the language out of the URL, so no route has it.
const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	locales: ["en", "es"],
	defaultLocale: "en",
	locale: () => "es",
	localize: (url, locale) => new URL(`/${locale}`, url),
});
const meta = { title: "T", description: "d" };
const home = site.page("/", { meta });
const privacy = site.page("/privacy", { meta });
const post = site.page("/blog/$slug", { meta: ({ title }: { title: string }) => ({ title, description: "d" }) });
privacy.head({ params: {} });
post.head({ params: { slug: "a" }, loaderData: { title: "A" } });
// @ts-expect-error unknown route
site.page("/es/privacy", { meta });
site.app([home, privacy], { ignore: ["/blog/$slug"] });
// @ts-expect-error Route without SEO: /privacy
site.app([home], { ignore: ["/blog/$slug"] });
