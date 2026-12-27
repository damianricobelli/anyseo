import { expect, test } from "vitest";
import { defineSite, product } from "../index";
import { routeTypes } from "../integration";

const site = defineSite({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
interface Data {
	title: string;
	draft?: boolean;
}
const post = site.page("/blog/[slug]" as never, {
	meta: ({ title, draft }: Data) =>
		draft
			? { index: false, title }
			: { title, description: "d", schema: [product({ name: title, offers: { price: 1, currency: "USD" } })] },
}) as any;

test("escaped HTML", () => {
	const html = post.head({ params: { slug: "a" }, data: { title: `"><script>` } });
	expect(html).not.toContain("<script>");
	expect(html).toContain(`<link rel="canonical" href="https://acme.com/blog/a">`);
});
test("route types: pages only, with their parameters", () => {
	const page = { type: "page", origin: "project" } as const;
	const types = routeTypes([
		{ ...page, pattern: "/", params: [] },
		{ ...page, pattern: "/blog/[slug]", params: ["slug"] },
		{ ...page, pattern: "/docs/[...path]", params: ["...path"] },
		{ ...page, pattern: "/404", params: [] },
		{ pattern: "/sitemap.xml", params: [], type: "endpoint", origin: "project" },
		{ pattern: "/_image", params: [], type: "endpoint", origin: "internal" },
	]);
	expect(types.match(/^\t{3}.*$/gm)).toEqual([
		`\t\t\t"/": {};`,
		`\t\t\t"/blog/[slug]": { "slug": string };`,
		`\t\t\t"/docs/[...path]": { "path"?: string };`,
	]);
});

test("the language can come from Astro and not from the route", () => {
	const world = defineSite({
		url: "https://acme.com",
		name: "Acme",
		locales: ["en", "es"],
		defaultLocale: "en",
		localize: (url, locale) => url.replace("acme.com", `acme.com/${locale}`),
	});
	const guide = world.page("/guide", { meta: { title: "G", description: "d" } });
	expect(guide.head({ locale: "es" })).toContain('rel="canonical" href="https://acme.com/es/guide"');
	// @ts-expect-error language not declared
	guide.head({ locale: "fr" });
});
