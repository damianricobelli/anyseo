import { afterEach, expect, test, vi } from "vitest";
import { defineSite, product } from "../index";

const site = defineSite({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
interface Data {
	title: string;
	draft?: boolean;
}
const post = site.page("/blog/$slug" as never, {
	meta: ({ title, draft }: Data) =>
		draft
			? { index: false, title }
			: { title, description: "d", schema: [product({ name: title, offers: { price: 1, currency: "USD" } })] },
}) as any;

afterEach(() => vi.restoreAllMocks());
test("head", () => {
	const { meta, links } = post.head({ params: { slug: "a" }, loaderData: { title: "A" } });
	expect(meta).toContainEqual({ title: "A · Acme" });
	expect(links).toContainEqual({ rel: "canonical", href: "https://acme.com/blog/a" });
});
test("a route without a loader is called out in development, a pending one is not", () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	post.head({ params: { slug: "b" }, match: { status: "pending" } });
	expect(warn).not.toHaveBeenCalled();
	post.head({ params: { slug: "b" }, match: { status: "success" } });
	expect(warn.mock.calls[0]?.join(" ")).toContain("SEO102");
});

test("the route's own head, when the router takes the language out of the URL", () => {
	let current: "en" | "es" = "en";
	const world = defineSite({
		url: "https://acme.com",
		name: "Acme",
		locales: ["en", "es"],
		defaultLocale: "en",
		locale: () => current,
		localize: (url, locale) => (locale === "en" ? url : url.replace("acme.com", `acme.com/${locale}`)),
	});
	const { head } = world.page("/privacy" as never, {
		meta: (_: void, { locale }: { locale: string }) => ({ title: locale, description: "d" }),
	}) as any;
	expect(head({ params: {} }).links).toContainEqual({ rel: "canonical", href: "https://acme.com/privacy" });
	current = "es";
	expect(head({ params: {} }).meta).toContainEqual({ title: "es" });
	expect(head({ params: {} }).meta).toContainEqual({ property: "og:locale", content: "es_ES" });
	expect(head({ params: {} }).links).toEqual([
		{ rel: "canonical", href: "https://acme.com/es/privacy" },
		{ rel: "alternate", hrefLang: "en", href: "https://acme.com/privacy" },
		{ rel: "alternate", hrefLang: "es", href: "https://acme.com/es/privacy" },
		{ rel: "alternate", hrefLang: "x-default", href: "https://acme.com/privacy" },
	]);
});
