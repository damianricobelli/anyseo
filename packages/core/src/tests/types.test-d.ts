import { createSite, defineSite, product, softwareApplication } from "../index";

type Routes = { "/": {}; "/about": {}; "/blog/[slug]": { slug: string }; "/[locale]/docs": { locale: string } };
type Post = { title: string; excerpt: string; summary: string | null; draft: boolean };
const site = createSite<Routes>({ url: "https://acme.com", name: "Acme" });
const home = site.page("/", { meta: { title: "Home", description: "d" } });
const about = site.page("/about", { meta: { title: "About", description: "d" } });
const post = site.page("/blog/[slug]", {
	meta: ({ post }: { post: Post }) =>
		post.draft ? { index: false, title: post.title } : { title: post.title, description: post.excerpt },
});
const docs = site.page("/[locale]/docs", { meta: { title: "Docs", description: "d" } });

// Routes and parameters.
// @ts-expect-error unknown route
site.page("/abuot", { meta: { title: "A", description: "d" } });
post.url({ slug: "a" });
about.url();
// @ts-expect-error parameter missing
post.url();
// @ts-expect-error parameter misspelled
post.url({ slugg: "a" });
// @ts-expect-error data missing
post.resolve({ params: { slug: "a" } });

// Metadata.
// @ts-expect-error description missing
site.page("/about", { meta: { title: "A" } });
// @ts-expect-error description can be null
site.page("/about", { meta: ({ post }: { post: Post }) => ({ title: post.title, description: post.summary }) });
// @ts-expect-error invented property
site.page("/about", { meta: { title: "A", description: "d", ogImage: "x" } });
// @ts-expect-error invented property, from a function
site.page("/about", { meta: ({ post }: { post: Post }) => ({ title: post.title, description: "d", keywords: "x" }) });
// @ts-expect-error a noindex page has no canonical
site.page("/about", { meta: { index: false, title: "A", canonical: "https://acme.com/" } });
// @ts-expect-error image without alt
site.page("/about", { meta: { title: "A", description: "d", image: { url: "/a.png" } } });
site.page("/about", { meta: { index: false, title: "A" } });
// `index` may be a value: then the page can be indexable, and needs a description.
site.page("/about", {
	meta: ({ post }: { post: Post }) => ({ index: !post.draft, title: post.title, description: post.excerpt }),
});
// @ts-expect-error description missing when index is not literally false
site.page("/about", { meta: ({ post }: { post: Post }) => ({ index: !post.draft, title: post.title }) });

// Lists.
const listed = post.list(() => [{ params: { slug: "a" }, data: { post: {} as Post } }]);
post.list(() => [{ params: { slug: "a" }, indexed: true }]);
// @ts-expect-error neither data nor indexed
post.list(() => [{ params: { slug: "a" } }]);

// Coverage.
const docsList = docs.list(() => [{ params: { locale: "es" } }]);
site.app([home, about, listed, docsList]);
site.app([home, about, listed], { ignore: ["/[locale]/docs"] });
// @ts-expect-error Route without SEO: /about
site.app([home, listed, docsList]);
// @ts-expect-error Missing .list() for: /blog/[slug]
site.app([home, about, post, docsList]);
// @ts-expect-error a route that does not exist cannot be ignored
site.app([home, about, listed, docsList], { ignore: ["/gone"] });

// Languages.
const world = createSite<Routes, "es" | "en">({
	url: "https://acme.com",
	name: "Acme",
	locales: ["es", "en"],
	defaultLocale: "es",
});
const worldDocs = world.page("/[locale]/docs", {
	meta: (_: void, { locale }) => ({ title: locale satisfies "es" | "en", description: "d" }),
});
// The language alone does not need a list.
world.app([worldDocs], { ignore: ["/", "/about", "/blog/[slug]"] });
// @ts-expect-error language not declared
world.page("/about", { meta: { title: "A", description: "d" }, alternates: { fr: "/fr/about" } });
// @ts-expect-error defaultLocale not in locales
createSite<Routes, "es">({ url: "https://acme.com", name: "Acme", locales: ["es"], defaultLocale: "en" });

// Structured data.
product({ name: "Chair", offers: { price: 90, currency: "USD" } });
// @ts-expect-error Google needs offers, a review or a rating
product({ name: "Chair" });
// @ts-expect-error and an app needs a rating or a review too
softwareApplication({ name: "App", offers: { price: 0, currency: "USD" } });

// Without a registered router, the pattern types the parameters and nothing else is required.
const plain = defineSite({ url: "https://acme.com", name: "Acme" });
const item = plain.page("/shop/:id", { meta: { title: "Item", description: "d" } });
item.url({ id: "1" });
// @ts-expect-error parameter missing
item.url();
plain.app([item.list(() => [{ params: { id: "1" } }])]);
// @ts-expect-error Missing .list()
plain.app([item]);

const translated = defineSite({ url: "https://a.com", name: "A", locales: ["en", "es"], defaultLocale: "en" });
// `meta` waits for its context while `alternates` does not: both must still agree on the data.
translated.page("/:locale/:slug", {
	meta: (data: { title: string }, { locale }) => ({ title: `${data.title} ${locale}`, description: "d" }),
	alternates: (data: { title: string }) => ({ en: { slug: data.title }, es: { slug: data.title } }),
});
translated.page("/:locale/:slug", {
	meta: (data: { title: string }) => ({ title: data.title, description: "d" }),
	// @ts-expect-error alternates reads the same data as meta
	alternates: (data: { other: number }) => ({ en: { slug: "a" }, es: { slug: String(data.other) } }),
});
translated.page("/:locale/:slug", {
	meta: { title: "T", description: "d" },
	// @ts-expect-error parameters for one language ask for all of them
	alternates: { es: { slug: "a" } },
});
translated.page("/:locale/:slug", { meta: { title: "T", description: "d" }, alternates: { es: false } });
// @ts-expect-error The data has to be declared: it is never a silent any
translated.page("/x", { meta: (data) => ({ title: data.title, description: "d" }) });
plain.page("/x/:slug()", { meta: { title: "X", description: "d" } }).url({ slug: "a" });

plain.page("/p", { meta: { title: "P", description: "d", preview: { image: "large", snippet: false } } });
// @ts-expect-error not a size that search knows
plain.page("/p", { meta: { title: "P", description: "d", preview: { image: "huge" } } });

// Parameters inside a segment, patterns and catch-alls.
const meta = { title: "X", description: "d" };
plain.page("/post-[id]", { meta }).url({ id: "1" });
plain.page("/[a]-[b]", { meta }).url({ a: "1", b: "2" });
plain.page("/x/[id=int]", { meta }).url({ id: "1" });
plain.page("/x/:id(\\d+)", { meta }).url({ id: "1" });
plain.page("/x/:id(\\d+)?", { meta }).url();
plain.page("/x/:rest+", { meta }).url({ rest: ["a"] });
plain.page("/x/{$name}.txt", { meta }).url({ name: "a" });
plain.page("/x/:post-id", { meta }).url({ "post-id": "a" });
plain.page("/docs/*", { meta }).url({ "*": "a/b" });
// @ts-expect-error parameter missing
plain.page("/docs/*", { meta }).url();
// @ts-expect-error a page whose meta reads data needs it for the sitemap too
plain.app([plain.page("/", { meta: ({ hero }: { hero: string }) => ({ title: hero, description: "d" }) })]);
