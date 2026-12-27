import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { defineSite, product } from "../index";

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

const props = { params: Promise.resolve({ slug: "a" }) };
test("metadata from the loaded data", async () => {
	const load = async ({ slug }: { slug: string }) => ({ title: `Post ${slug}` });
	expect(await post.metadata(load)(props)).toMatchObject({
		title: { absolute: "Post a · Acme" },
		description: "d",
		alternates: { canonical: "https://acme.com/blog/a" },
		openGraph: { title: "Post a", url: "https://acme.com/blog/a", siteName: "Acme" },
	});
	expect(await post.metadata(() => ({ title: "x", draft: true }))(props)).toMatchObject({
		robots: "noindex",
		alternates: undefined,
	});
});
test("searchParams are not touched unless the page declares them", async () => {
	// biome-ignore lint/suspicious/noThenProperty: it stands for the promise that Next passes
	const searchParams = { then: () => expect.fail("reading it makes the route dynamic") };
	await post.metadata(() => ({ title: "x" }))({ ...props, searchParams });
});
test("structured data cannot close its own script", () => {
	const html = renderToStaticMarkup(post.JsonLd({ params: { slug: "a" }, data: { title: "</script><b>" } }));
	expect(html.match(/<\/script>/g)).toHaveLength(1);
});

test("structured data reads the parameters as the page has them, encoded", () => {
	const named = site.page(
		"/shop/[name]" as never,
		{
			meta: (_: void, { params }: any) => ({
				title: params.name,
				description: "d",
				schema: [product({ name: params.name, offers: { price: 1, currency: "USD" } })],
			}),
		} as never,
	) as any;
	expect(renderToStaticMarkup(named.JsonLd({ params: { name: "caf%C3%A9" } }))).toContain('"café"');
	// Not an encoded value: it stays as it is.
	expect(renderToStaticMarkup(named.JsonLd({ params: { name: "100%" } }))).toContain('"100%"');
});

test("a default language without a prefix, with the language in the route", async () => {
	const world = defineSite({
		url: "https://acme.com",
		name: "Acme",
		locales: ["en", "es"],
		defaultLocale: "en",
		localize: (url, locale) => (locale === "en" ? url : url.replace("acme.com", `acme.com/${locale}`)),
	});
	const guide = world.page("/[locale]/guide" as never, { meta: { title: "G", description: "d" } }) as any;
	const languages = {
		en: "https://acme.com/guide",
		es: "https://acme.com/es/guide",
		"x-default": "https://acme.com/guide",
	};
	const read = (locale: string) => guide.metadata()({ params: Promise.resolve({ locale }) });
	expect(await read("en")).toMatchObject({ alternates: { canonical: languages.en, languages } });
	expect(await read("es")).toMatchObject({
		alternates: { canonical: languages.es, languages },
		openGraph: { url: languages.es, locale: "es_ES" },
	});
});
