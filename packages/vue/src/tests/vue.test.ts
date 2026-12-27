import { expect, test } from "vitest";
import { bind, toUnhead } from "../bind";
import { product } from "../index";

const site = bind<any>(() => {})({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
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

test("follows the data, and turns off any other title template", () => {
	let read = () => ({}) as ReturnType<typeof toUnhead>;
	const other = bind<any>((input) => (read = input))({ url: "https://acme.com", name: "Acme" });
	const data: { current?: Data } = {};
	(other.page("/blog/:slug", { meta: ({ title }: Data) => ({ title, description: "d" }) }) as any).useSeo(() => ({
		params: { slug: "a" },
		data: data.current,
	}));
	expect(read()).toMatchObject({ title: "Acme", link: [] });
	data.current = { title: "A" };
	expect(read()).toMatchObject({
		title: "A",
		titleTemplate: null,
		link: [{ rel: "canonical", href: "https://acme.com/blog/a" }],
	});
});
test("structured data", () => {
	expect(toUnhead(post.resolve({ params: { slug: "a" }, data: { title: "A" } })).script).toHaveLength(1);
});

test("a page on its way out keeps its head when the route already has other parameters", () => {
	let read = () => ({}) as ReturnType<typeof toUnhead>;
	const other = bind<any>((input) => (read = input))({ url: "https://acme.com", name: "Acme" });
	const route: { params: object } = { params: {} };
	(other.page("/blog/:slug", { meta: { title: "A", description: "d" } }) as any).useSeo(() => ({
		params: route.params,
	}));
	// A mistake in the page itself is still an error.
	expect(read).toThrow("SEO101");
	route.params = { slug: "a" };
	const head = read();
	route.params = {};
	expect(read()).toBe(head);
});

test("the language of the page is the one of the document", () => {
	const world = bind<any>(() => {})({ url: "https://acme.com", name: "A", locales: ["en", "es"], defaultLocale: "en" });
	const guide = world.page("/:locale/guide", { meta: { title: "A", description: "d" } }) as any;
	expect(toUnhead(guide.resolve({ params: { locale: "es" } })).htmlAttrs).toMatchObject({ lang: "es" });
	expect(toUnhead(post.resolve({ params: { slug: "a" }, data: { title: "A" } }))).not.toHaveProperty("htmlAttrs");
});

test("a language that is not in the route comes from what the page reads", () => {
	let read = () => ({}) as ReturnType<typeof toUnhead>;
	const world = bind<any>((input) => (read = input))({
		url: "https://acme.com",
		name: "A",
		locales: ["en", "es"],
		defaultLocale: "en",
		localize: (url, locale) => url.replace("acme.com", `acme.com/${locale}`),
	});
	const now = { locale: "en" };
	(world.page("/guide", { meta: { title: "A", description: "d" } }) as any).useSeo(() => ({ locale: now.locale }));
	expect(read()).toMatchObject({ link: [{ href: "https://acme.com/en/guide" }, {}, {}, {}] });
	now.locale = "es";
	expect(read()).toMatchObject({
		link: [{ href: "https://acme.com/es/guide" }, {}, {}, {}],
		htmlAttrs: { lang: "es" },
	});
});
