import { expect, test } from "vitest";
import { defineSite, product } from "../index";

const site = defineSite({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
interface Data {
	title: string;
	draft?: boolean;
}
const post = site.page("/blog/:slug" as never, {
	meta: ({ title, draft }: Data) =>
		draft
			? { index: false, title }
			: { title, description: "d", schema: [product({ name: title, offers: { price: 1, currency: "USD" } })] },
}) as any;

test("descriptors", () => {
	const tags = post.meta({ params: { slug: "a" }, loaderData: { title: "A" } });
	expect(tags).toContainEqual({ title: "A · Acme" });
	expect(tags).toContainEqual({ tagName: "link", rel: "canonical", href: "https://acme.com/blog/a" });
	expect(tags.some((tag: object) => "script:ld+json" in tag)).toBe(true);
});
test("a failed loader leaves the site name and no noindex", () => {
	expect(post.meta({ params: { slug: "a" }, loaderData: undefined })).toEqual([{ title: "Acme" }]);
});

test("the language in the URL and not in the route", () => {
	const world = defineSite({
		url: "https://acme.com",
		name: "Acme",
		locales: ["en", "es"],
		defaultLocale: "en",
		locale: () => "es",
		localize: (url, locale) => (locale === "en" ? url : url.replace("acme.com", `acme.com/${locale}`)),
	});
	const about = world.page("/about" as never, { meta: { title: "A", description: "d" } }) as any;
	const tags = about.meta({ params: {} });
	expect(tags).toContainEqual({ tagName: "link", rel: "canonical", href: "https://acme.com/es/about" });
	expect(tags).toContainEqual({ tagName: "link", rel: "alternate", href: "https://acme.com/about", hrefLang: "en" });
	expect(tags).toContainEqual({ property: "og:locale", content: "es_ES" });
});
