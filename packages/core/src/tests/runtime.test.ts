import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import {
	createSite,
	defineSite,
	jobPosting,
	organization,
	product,
	resolveOr,
	toHtml,
	toRegExp,
	validate,
	webSite,
} from "../index";
import { emit, withHead } from "../node";
import { build } from "../path";

const site = defineSite({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
type Post = { title: string; excerpt: string; draft?: boolean };
const post = site.page("/blog/:slug", {
	meta: ({ post }: { post: Post }) =>
		post.draft
			? { index: false, title: post.title }
			: { title: post.title, description: post.excerpt, type: "article" },
});
const about = site.page("/about", { meta: { title: "About", description: "Who we are" } });
const request = (path: string) => new Request(`http://localhost:3000${path}`);

test("reads the route syntax of every router", () => {
	const cases: [string, Record<string, unknown>, string][] = [
		["/", {}, "/"],
		["/(shop)/cart", {}, "/cart"],
		["/blog/[slug]", { slug: "a b" }, "/blog/a%20b"],
		["/blog/$slug", { slug: "a" }, "/blog/a"],
		["/blog/:slug", { slug: "a" }, "/blog/a"],
		["/docs/[...path]", { path: ["a", "b c"] }, "/docs/a/b%20c"],
		["/docs/[...path]", { path: "a/b" }, "/docs/a/b"],
		["/docs/:path(.*)", { path: "a/b" }, "/docs/a/b"],
		["/docs/$", { _splat: "a/b" }, "/docs/a/b"],
		["/docs/*", { "*": "a/b" }, "/docs/a/b"],
		["/[[lang]]/x", {}, "/x"],
		["/{-$locale}/x", { locale: "en" }, "/en/x"],
		["/:locale?/x", {}, "/x"],
		["/n/[id=int]", { id: 7 }, "/n/7"],
		["/post-[id]", { id: 7 }, "/post-7"],
		["/[a]-[b]", { a: "x", b: "y z" }, "/x-y%20z"],
		["/p/v-:id()", { id: 7 }, "/p/v-7"],
		["/x/{$id}.html", { id: 7 }, "/x/7.html"],
		["/p/:post-id", { "post-id": 7 }, "/p/7"],
		["/files/*", {}, "/files"],
		["/files/$", { _splat: "" }, "/files"],
		["/files/[...path]", { path: undefined }, "/files"],
	];
	for (const [route, params, path] of cases) {
		expect(build(route, params), route).toBe(path);
		expect(toRegExp(route).test(path), `${route} matches ${path}`).toBe(true);
	}
	expect(() => build("/blog/[slug]", {})).toThrow("SEO101");
	expect(() => build("/blog/[slug]", { slug: ".." })).toThrow("SEO101");
	expect(() => build("/[...path]", { path: "../x" })).toThrow("SEO101");
	expect(toRegExp("/blog/[slug]").test("/blog/a/b")).toBe(false);
});

test("a page gives title, description, canonical and social tags", () => {
	const head = about.resolve();
	expect(head).toMatchObject({
		title: "About · Acme",
		heading: "About",
		canonical: "https://acme.com/about",
		indexable: true,
	});
	expect(toHtml(head)).toContain('<link rel="canonical" href="https://acme.com/about">');
	expect(toHtml(head)).toContain('<meta property="og:title" content="About">');
});

test("html is escaped, and JSON-LD cannot close its script", () => {
	const page = site.page("/x", {
		meta: {
			title: '<b>"A" & B',
			description: "d",
			schema: [product({ name: "</script><script>", offers: { price: 1, currency: "USD" } })],
		},
	});
	const html = toHtml(page.resolve());
	expect(html).toContain("<title>&lt;b&gt;&quot;A&quot; &amp; B · Acme</title>");
	expect(html.match(/<\/script>/g)).toHaveLength(1);
});

test("a noindex page has no canonical and stays out of the sitemap", async () => {
	expect(
		post.resolve({ params: { slug: "x" }, data: { post: { title: "T", excerpt: "e", draft: true } } }),
	).toMatchObject({ indexable: false, canonical: undefined });
	const app = site.app([
		about,
		post.list(() => [
			{ params: { slug: "one" }, data: { post: { title: "One", excerpt: "e" } }, lastmod: new Date(0) },
			{ params: { slug: "draft" }, data: { post: { title: "Draft", excerpt: "e", draft: true } } },
		]),
	]);
	expect((await app.entries()).map((entry) => entry.path)).toEqual(["/about", "/blog/one"]);
	expect((await app.pages()).map((entry) => entry.path)).toEqual(["/about", "/blog/one", "/blog/draft"]);
	const response = await app.fetch(request("/sitemap.xml"));
	expect(response.headers.get("content-type")).toContain("xml");
	expect(await response.text()).toContain(
		"<loc>https://acme.com/blog/one</loc><lastmod>1970-01-01T00:00:00.000Z</lastmod>",
	);
	expect(await (await app.fetch(request("/robots.txt"))).text()).toBe(
		"User-agent: *\nAllow: /\n\nSitemap: https://acme.com/sitemap.xml\n",
	);
	expect((await app.fetch(request("/other"))).status).toBe(404);
});

test("an entry says it is indexable, or brings the data that does", async () => {
	const without = site.app([post.list(() => [{ params: { slug: "a" } } as never])]);
	await expect(without.entries()).rejects.toThrow("SEO105");
	const stated = site.app([post.list(() => [{ params: { slug: "a" }, indexed: true }])]);
	expect(await stated.entries()).toHaveLength(1);
	expect(await site.app([post.list(false)]).entries()).toEqual([]);
	await expect(site.app([post as never]).entries()).rejects.toThrow("SEO104");
});

test("an error in meta is not hidden as missing data", async () => {
	const broken = site.page("/b/:id", {
		meta: (_: { a: 1 }): { title: string; description: string } => {
			throw new Error("mine");
		},
	});
	expect(() => resolveOr(broken, { params: { id: "1" }, data: { a: 1 } }, "Acme")).toThrow("mine");
	await expect(site.app([broken.list(() => [{ params: { id: "1" }, data: { a: 1 } }])]).entries()).rejects.toThrow(
		"mine",
	);
});

test("a head without data is the site's name, never noindex", () => {
	const head = resolveOr(post, { params: { slug: "a" } }, "Acme");
	expect(head.title).toBe("Acme");
	expect(toHtml(head)).toBe("<title>Acme</title>");
});

test("a preview is noindex, crawlable, and has an empty sitemap", async () => {
	const preview = defineSite({ url: "https://acme.com", name: "Acme", indexable: false });
	const page = preview.page("/about", { meta: { title: "About", description: "d" } });
	expect(page.resolve().indexable).toBe(false);
	const app = preview.app([page]);
	expect(await app.entries()).toEqual([]);
	expect(app.robots()).toBe("User-agent: *\nAllow: /\n");
});

test("only declared query parameters reach the canonical", () => {
	const shop = site.page("/shop", {
		search: ["page"],
		meta: (_: void, { search }) => ({ title: `Shop ${search.page ?? 1}`, description: "d" }),
	});
	const input = { search: { page: "2", utm_source: "x" } as { page: string } };
	expect(shop.resolve(input).canonical).toBe("https://acme.com/shop?page=2");
});

test("another canonical leaves the sitemap", async () => {
	const copy = site.page("/copy", { meta: { title: "C", description: "d", canonical: "https://acme.com/about" } });
	expect((await site.app([about, copy]).entries()).map((entry) => entry.path)).toEqual(["/about"]);
});

test("robots.txt cannot block a page of the sitemap", async () => {
	await expect(site.app([about], { robots: { disallow: ["/ab"] } }).entries()).rejects.toThrow("SEO103");
	expect(await site.app([about], { robots: { disallow: ["/a*"], allow: ["/about"] } }).entries()).toHaveLength(1);
	expect(
		site
			.app([about], { robots: { disallow: ["/admin"], rules: [{ userAgent: ["GPTBot"], disallow: ["/"] }] } })
			.robots(),
	).toBe(
		"User-agent: *\nDisallow: /admin\n\nUser-agent: GPTBot\nDisallow: /\n\nSitemap: https://acme.com/sitemap.xml\n",
	);
});

type Localized = {
	"/[locale]/blog/[slug]": { locale: string; slug: string };
	"/{-$locale}/about": { locale?: string };
	"/legal": {};
	"/en/legal": {};
};
const world = createSite<Localized, "es" | "en">({
	url: "https://acme.com",
	name: "Acme",
	locales: ["es", "en"],
	defaultLocale: "es",
});

test("hreflang is reciprocal, with x-default, in the head and in the sitemap", async () => {
	type Data = { title: string; slugs: Partial<Record<"es" | "en", string>> };
	const article = world.page("/[locale]/blog/[slug]", {
		meta: (data: Data, { locale }) => ({ title: `${data.title} ${locale}`, description: "d" }),
		alternates: (data: Data) => ({
			es: data.slugs.es ? { slug: data.slugs.es } : false,
			en: data.slugs.en ? { slug: data.slugs.en } : false,
		}),
	});
	const both = { title: "T", slugs: { es: "hola", en: "hello" } };
	const languages = {
		es: "https://acme.com/es/blog/hola",
		en: "https://acme.com/en/blog/hello",
		"x-default": "https://acme.com/es/blog/hola",
	};
	expect(article.resolve({ params: { locale: "es", slug: "hola" }, data: both }).languages).toEqual(languages);
	expect(article.resolve({ params: { locale: "en", slug: "hello" }, data: both }).languages).toEqual(languages);
	const about = world.page("/{-$locale}/about", { meta: { title: "A", description: "d" } });
	const entries = await world
		.app(
			[
				about,
				article.list(() => [
					{ params: { slug: "hola" }, data: both },
					{ params: { slug: "solo" }, data: { title: "S", slugs: { es: "solo" } } },
				]),
			],
			{ ignore: ["/legal", "/en/legal"] },
		)
		.entries();
	expect(entries.map((entry) => entry.path)).toEqual([
		"/about",
		"/en/about",
		"/es/blog/hola",
		"/en/blog/hello",
		"/es/blog/solo",
	]);
	expect(entries[0]?.languages).toEqual({
		es: "https://acme.com/about",
		en: "https://acme.com/en/about",
		"x-default": "https://acme.com/about",
	});
	for (const entry of entries) {
		for (const [lang, href] of Object.entries(entry.languages)) {
			if (lang === "x-default") continue;
			expect(entries.find((other) => other.loc === href)?.languages).toEqual(entry.languages);
		}
	}
	expect(entries[4]?.languages).toEqual({});
});

test("pages with a route per language point at each other by path", () => {
	const legal = world.page("/legal", { meta: { title: "L", description: "d" }, alternates: { en: "/en/legal" } });
	expect(legal.resolve().languages).toEqual({
		es: "https://acme.com/legal",
		en: "https://acme.com/en/legal",
		"x-default": "https://acme.com/legal",
	});
});

test("a section has its own defaults", () => {
	const blog = site.extend({ title: (page) => `${page} · Acme Blog`, type: "article" });
	const html = toHtml(blog.page("/blog", { meta: { title: "Blog", description: "d" } }).resolve());
	expect(html).toContain("<title>Blog · Acme Blog</title>");
	expect(html).toContain('property="og:type" content="article"');
	expect(about.resolve().title).toBe("About · Acme");
});

test("a big site gets a sitemap index", async () => {
	const app = site.app([
		post.list(() =>
			Array.from({ length: 50_001 }, (_, id) => ({ params: { slug: String(id) }, indexed: true as const })),
		),
	]);
	expect(await app.sitemap()).toContain("<loc>https://acme.com/sitemap-2.xml</loc>");
	expect((await (await app.fetch(request("/sitemap-2.xml"))).text()).match(/<url>/g)).toHaveLength(1);
});

test("structured data is checked against what Google requires", () => {
	expect(validate(product({ name: "Chair", offers: { price: 90, currency: "USD" } }))).toEqual([]);
	expect(validate({ "@type": "Product", name: "Chair" })).toEqual([
		{ type: "Product", missing: "offers, review, aggregateRating" },
	]);
	expect(validate({ "@graph": [{ "@type": "Event", name: "E" }] })).toHaveLength(2);
	expect(validate({ "@type": "Organization" })).toEqual([]);
});

test("emit writes one HTML per page and keeps the rest of the template", async () => {
	const directory = await mkdtemp(join(tmpdir(), "anyseo-"));
	await writeFile(
		join(directory, "index.html"),
		'<html><head><meta charset="utf-8"><title>App</title><meta name="description" content="old"><link rel="icon" href="/i.svg"></head><body></body></html>',
	);
	const app = site.app([
		about,
		post.list(() => [{ params: { slug: "$1" }, data: { post: { title: "$& money", excerpt: "e" } } }]),
	]);
	expect(await emit(app, directory, { html: true })).toEqual([
		"sitemap.xml",
		"robots.txt",
		"about/index.html",
		"blog/$1/index.html",
	]);
	const html = await readFile(join(directory, "about/index.html"), "utf8");
	expect(html.match(/<title>/g)).toHaveLength(1);
	expect(html).not.toContain("old");
	expect(html).toContain('rel="icon"');
	expect(await readFile(join(directory, "blog/$1/index.html"), "utf8")).toContain("<title>$&amp; money · Acme</title>");
});

test("a relative site url fails at once", () => {
	expect(() => defineSite({ url: "acme.com" as "https://x", name: "A" })).toThrow("SEO106");
});

test("trailingSlash reaches every URL of the page and of the sitemap", async () => {
	const slashed = defineSite({
		url: "https://acme.com",
		name: "Acme",
		trailingSlash: true,
		locales: ["en", "es"],
		defaultLocale: "en",
	});
	const home = slashed.page("/", { meta: { title: "Home", description: "d" } });
	const guide = slashed.page("/:locale/guide", {
		meta: { title: "Guide", description: "d" },
		alternates: { es: "/es/guia" },
	});
	const { canonical, languages } = guide.resolve({ params: { locale: "en" } });
	expect(canonical).toBe("https://acme.com/en/guide/");
	expect(languages.es).toBe("https://acme.com/es/guia/");
	expect(guide.path({ locale: "en" })).toBe("/en/guide/");
	const xml = await slashed.app([home, guide]).sitemap();
	expect(xml).toContain("<loc>https://acme.com/</loc>");
	expect(xml).toContain("<loc>https://acme.com/en/guide/</loc>");
});

const bilingual = defineSite({ url: "https://acme.com", name: "Acme", locales: ["en", "es"], defaultLocale: "en" });
const text = { title: "T", description: "d" };

test("a route per language speaks the language of its own path", () => {
	const page = bilingual
		.page("/es/nosotros", { meta: text, alternates: { en: "/about", es: "/es/nosotros" } })
		.resolve();
	expect(page.languages).toEqual({
		en: "https://acme.com/about",
		es: "https://acme.com/es/nosotros",
		"x-default": "https://acme.com/about",
	});
	expect(toHtml(page)).toContain('property="og:locale" content="es_ES"');
	const about = bilingual.page("/about", { meta: text, alternates: { es: "/es/nosotros" } }).resolve();
	expect(about.languages).toEqual(page.languages);
});

test("alternates with parameters name every language", () => {
	const page = bilingual.page("/[locale]/blog/[slug]", { meta: text, alternates: { es: { slug: "hola" } } as never });
	expect(() => page.resolve({ params: { locale: "es", slug: "hola" } })).toThrow("SEO107");
});

test("a site in a folder keeps it in every address", async () => {
	const repo = defineSite({ url: "https://user.github.io/repo", name: "R", image: { url: "/og.png", alt: "" } });
	const page = repo.page("/about", { meta: text });
	expect(page.resolve()).toMatchObject({ canonical: "https://user.github.io/repo/about" });
	expect(page.resolve().image?.url).toBe("https://user.github.io/repo/og.png");
	expect(page.path()).toBe("/about");
	expect(repo.app([page]).robots()).toContain("Sitemap: https://user.github.io/repo/sitemap.xml");
});

test("the sitemap says which date is wrong, and never answers for a part that is not there", async () => {
	const dated = (lastmod: Date | string) => site.app([site.page("/a", { meta: text, lastmod })]);
	expect(await dated("2026-01-31 10:00:00Z").sitemap()).toContain("<lastmod>2026-01-31T10:00:00.000Z</lastmod>");
	expect(await dated("2026-01-31").sitemap()).toContain("<lastmod>2026-01-31</lastmod>");
	await expect(dated("nope").sitemap()).rejects.toThrow("SEO108");
	await expect(dated(new Date("nope")).sitemap()).rejects.toThrow("SEO108");
	expect((await dated("2026").fetch("/sitemap-1.xml")).status).toBe(200);
	expect((await dated("2026").fetch("/sitemap-0.xml")).status).toBe(404);
	expect((await dated("2026").fetch("/sitemap-9.xml")).status).toBe(404);
});

test("the home page stays in the sitemap with a canonical without its slash", async () => {
	const home = site.page("/", { meta: { ...text, canonical: "https://acme.com" } });
	expect(await site.app([home]).entries()).toHaveLength(1);
});

test("robots.txt rules match however the address is written", async () => {
	const cafe = site.page("/blog/:slug", { meta: text }).list(() => [{ params: { slug: "café" } }]);
	await expect(site.app([cafe], { robots: { disallow: ["/blog/café"] } }).sitemap()).rejects.toThrow("SEO103");
});

test("the head replaces the template's own tags, and nothing else", () => {
	const template = `<html><head><title>Old</title><meta name='description' content='a > b'><meta content="x > y" name="description">
<link rel="alternate" type="application/rss+xml" href="/rss"></head><body><svg><title>Logo</title></svg></body></html>`;
	const head = site.page("/a", {
		meta: { ...text, schema: [product({ name: "C", offers: { price: 1, currency: "USD" } })] },
	});
	const once = withHead(template, head.resolve());
	expect(once.match(/name=.description/g)).toHaveLength(1);
	expect(once).toContain("rss+xml");
	expect(once).toContain("<title>Logo</title>");
	expect(once).not.toContain("Old");
	expect(withHead(once, head.resolve())).toBe(once);
});

test("a remote job says where people can work from, and any other its country", () => {
	const job = { title: "Dev", description: "d", posted: "2026-01-01", organization: "Acme" };
	expect(validate(jobPosting({ ...job, remote: "Spain" }))).toEqual([]);
	expect(validate(jobPosting({ ...job, address: { country: "ES", city: "Madrid" } }))).toEqual([]);
	expect(validate({ "@type": "JobPosting", ...job })).not.toEqual([]);
});

test("what search may show: the site's own, changed by a page, in one tag", () => {
	const large = defineSite({ url: "https://acme.com", name: "Acme", preview: { image: "large", snippet: 100 } });
	const robots = (extra: object) =>
		large
			.page("/a", { meta: { ...text, ...extra } as typeof text })
			.resolve()
			.tags.flatMap((tag) =>
				tag.tag === "meta" && "name" in tag.attrs && tag.attrs.name === "robots" ? [tag.attrs.content] : [],
			);
	expect(robots({})).toEqual(["max-image-preview:large, max-snippet:100"]);
	expect(robots({ preview: { snippet: false, video: 0 } })).toEqual([
		"max-image-preview:large, nosnippet, max-video-preview:0",
	]);
	expect(robots({ other: { robots: "noarchive" } })).toEqual(["max-image-preview:large, max-snippet:100, noarchive"]);
	expect(robots({ index: false })).toEqual(["noindex"]);
});

test("the sitemap has the page's own images once, and not the default one", async () => {
	const shop = defineSite({ url: "https://acme.com", name: "Acme", image: { url: "/og.png", alt: "" } });
	const chair = shop.page("/chair", {
		meta: {
			...text,
			image: { url: "/ñ.jpg", alt: "" },
			schema: [
				product({ name: "C", image: ["/ñ.jpg", "https://cdn.com/b?x=1&y=2"], offers: { price: 1, currency: "USD" } }),
			],
		},
	});
	const xml = await shop.app([chair, shop.page("/about", { meta: text })]).sitemap();
	expect(xml.match(/<image:loc>[^<]*/g)).toEqual([
		"<image:loc>https://acme.com/%C3%B1.jpg",
		"<image:loc>https://cdn.com/b?x=1&amp;y=2",
	]);
});

test("the language of the document is the page's", () => {
	const page = bilingual.page("/[locale]/guide", { meta: text });
	const template = '<!doctype html><html class="a" lang="en"><head></head></html>';
	const html = withHead(template, page.resolve({ params: { locale: "es" } }));
	expect(html).toContain('<html lang="es" class="a">');
	expect(withHead(html, page.resolve({ params: { locale: "es" } }))).toBe(html);
	// A site that declares no languages says nothing about it.
	expect(withHead(template, site.page("/a", { meta: text }).resolve())).toContain('<html class="a" lang="en">');
});

test("the name and the logo of the site", () => {
	const nodes = [
		webSite({ name: "Acme", url: "https://acme.com" }),
		organization({ name: "Acme", url: "https://acme.com", logo: "https://acme.com/l.png", address: { country: "ES" } }),
	];
	expect(nodes.flatMap((node) => validate(node))).toEqual([]);
	expect(nodes[1]).toMatchObject({ "@type": "Organization", address: { "@type": "PostalAddress" } });
	expect(validate({ "@type": "WebSite", name: "Acme" })).toHaveLength(1);
});

/** The router reads `/privacy` for every language: a middleware takes `/es` out of the URL. */
type Rewritten = { "/": {}; "/privacy": {}; "/blog/$slug": { slug: string } };
type Lang = "en" | "es" | "pt-BR";
const languages = { locales: ["en", "es", "pt-BR"], defaultLocale: "en" } as const;
const acme = { url: "https://acme.com", name: "Acme", ...languages } as const;
/** As i18n libraries do it: the home keeps its final slash and the default language has no prefix. */
const prefix = (url: string, locale: string) => {
	const address = new URL(url);
	if (locale !== "en") address.pathname = `/${locale}${address.pathname}`;
	return address;
};

test("a rewritten URL: the head and the sitemap have the address of each language", async () => {
	let current: Lang = "en";
	const site = createSite<Rewritten, Lang>({ ...acme, locale: () => current, localize: prefix });
	const privacy = site.page("/privacy", { meta: (_: void, { locale }) => ({ title: locale, description: "d" }) });
	const versions = {
		en: "https://acme.com/privacy",
		es: "https://acme.com/es/privacy",
		"pt-BR": "https://acme.com/pt-BR/privacy",
		"x-default": "https://acme.com/privacy",
	};
	for (const lang of languages.locales) {
		current = lang;
		const head = privacy.resolve();
		expect(head).toMatchObject({ title: lang, locale: lang, url: versions[lang], canonical: versions[lang] });
		expect(head.languages).toEqual(versions);
		expect(privacy.url()).toBe(versions[lang]);
		expect(resolveOr(privacy, {}, "Acme").url).toBe(versions[lang]);
	}
	current = "es";
	expect(privacy.path()).toBe("/es/privacy");
	expect(privacy.path({}, "en")).toBe("/privacy");
	expect(privacy.resolve({ locale: "pt-BR" }).canonical).toBe(versions["pt-BR"]);

	const entries = await site.app([privacy], { ignore: ["/", "/blog/$slug"] }).entries();
	expect(entries.map(({ loc, path, head }) => [loc, path, head?.title])).toEqual([
		[versions.en, "/privacy", "en"],
		[versions.es, "/es/privacy", "es"],
		[versions["pt-BR"], "/pt-BR/privacy", "pt-BR"],
	]);
	for (const entry of entries) expect(entry.languages).toEqual(versions);
});

test("only the home has a final slash when that is what localize returns", async () => {
	const site = createSite<Rewritten, Lang>({ ...acme, localize: prefix });
	const meta = { title: "T", description: "d" };
	const app = site.app([site.page("/", { meta }), site.page("/privacy", { meta })], { ignore: ["/blog/$slug"] });
	expect((await app.entries()).map((entry) => entry.loc)).toEqual([
		"https://acme.com/",
		"https://acme.com/es/",
		"https://acme.com/pt-BR/",
		"https://acme.com/privacy",
		"https://acme.com/es/privacy",
		"https://acme.com/pt-BR/privacy",
	]);
});

test("a domain per language", async () => {
	const hosts = { en: "acme.com", es: "acme.es", "pt-BR": "acme.com.br" };
	const site = createSite<Rewritten, Lang>({
		...acme,
		locale: () => "es",
		localize: (url, locale) => url.replace("acme.com", hosts[locale]),
	});
	const privacy = site.page("/privacy", { meta: { title: "T", description: "d" } });
	expect(privacy.resolve()).toMatchObject({
		canonical: "https://acme.es/privacy",
		languages: { en: "https://acme.com/privacy", "x-default": "https://acme.com/privacy" },
	});
	expect(privacy.path()).toBe("/privacy");
	const xml = await site.app([privacy], { ignore: ["/", "/blog/$slug"] }).sitemap();
	expect(xml.match(/<loc>[^<]*/g)).toEqual([
		"<loc>https://acme.com/privacy",
		"<loc>https://acme.es/privacy",
		"<loc>https://acme.com.br/privacy",
	]);
});

test("translated addresses: a path from localize, parameters from alternates", async () => {
	const names: Record<string, string> = { "/privacy": "/privacidad" };
	const site = createSite<Rewritten, Lang>({
		...acme,
		locale: () => "es",
		localize(url, locale) {
			const { pathname } = new URL(url);
			return locale === "en" ? pathname : `/${locale}${(locale === "es" && names[pathname]) || pathname}`;
		},
	});
	const privacy = site.page("/privacy", { meta: { title: "T", description: "d" } });
	expect(privacy.resolve().canonical).toBe("https://acme.com/es/privacidad");

	const article = site.page("/blog/$slug", {
		meta: (slugs: { en: string; es: string }, { locale }) => ({ title: `${slugs.en} ${locale}`, description: "d" }),
		alternates: (slugs: { en: string; es: string }) => ({
			en: { slug: slugs.en },
			es: { slug: slugs.es },
			"pt-BR": false,
		}),
	});
	const data = { en: "hello", es: "hola" };
	const both = {
		en: "https://acme.com/blog/hello",
		es: "https://acme.com/es/blog/hola",
		"x-default": "https://acme.com/blog/hello",
	};
	expect(article.resolve({ params: { slug: "hola" }, data })).toMatchObject({ canonical: both.es, languages: both });
	const list = (entry: { locale?: "es"; slug: string }) =>
		site
			.app([privacy, article.list(() => [{ params: { slug: entry.slug }, locale: entry.locale, data }])] as never)
			.entries();
	const all = (await list({ slug: "hello" })).slice(3);
	expect(all.map((entry) => entry.loc)).toEqual([both.en, both.es]);
	for (const entry of all) expect(entry.languages).toEqual(both);
	expect((await list({ slug: "hola", locale: "es" })).slice(3).map((entry) => entry.loc)).toEqual([both.es]);
});

test("a route per language under localize: a path of alternates has no language either", async () => {
	const site = defineSite({ ...acme, locales: ["en", "es"], localize: prefix });
	const text = { title: "T", description: "d" };
	const about = site.page("/about", { meta: text, alternates: { es: "/nosotros" } });
	const nosotros = site.page("/nosotros", { meta: text, alternates: { en: "/about", es: "/nosotros" } });
	const entries = await site.app([about, nosotros]).entries();
	expect(entries.map((entry) => entry.loc)).toEqual(["https://acme.com/about", "https://acme.com/es/nosotros"]);
	expect(entries[0]?.languages).toEqual(entries[1]?.languages);
	expect(entries[0]?.languages.es).toBe("https://acme.com/es/nosotros");
});

test("localize also writes the address of a route that has the language", async () => {
	// The default language has no prefix, and its route has a required parameter.
	const site = defineSite({ ...acme, localize: prefix });
	const guide = site.page("/[locale]/guide", { meta: { title: "T", description: "d" } });
	expect(guide.url({ locale: "en" })).toBe("https://acme.com/guide");
	expect(guide.url({ locale: "es" })).toBe("https://acme.com/es/guide");
	const head = guide.resolve({ params: { locale: "es" } });
	expect(head).toMatchObject({ canonical: "https://acme.com/es/guide", languages: { en: "https://acme.com/guide" } });
	expect((await site.app([guide]).entries()).map((entry) => entry.path)).toEqual([
		"/guide",
		"/es/guide",
		"/pt-BR/guide",
	]);
});

test("localize keeps the folder, the slash and the declared query of the site", () => {
	const site = defineSite({
		...acme,
		url: "https://acme.com/shop",
		trailingSlash: true,
		locale: () => "es",
		localize: (url, locale) => url.replace("/shop/", locale === "en" ? "/shop/" : `/shop/${locale}/`),
	});
	const chairs = site.page("/chairs", { meta: { title: "T", description: "d" }, search: ["page"] });
	expect(chairs.path()).toBe("/es/chairs/");
	expect(chairs.resolve({ search: { page: "2" } }).canonical).toBe("https://acme.com/shop/es/chairs/?page=2");
});

test("the sitemap never asks which language is being read", async () => {
	const locale = (): never => {
		throw new Error("there is no request");
	};
	const meta = (_: void, { locale }: { locale: string }) => ({ title: locale, description: "d" });
	const both = defineSite({ ...acme, locale, localize: prefix });
	expect(await both.app([both.page("/a", { meta })]).entries()).toHaveLength(3);
	const alone = defineSite({ ...acme, locale });
	expect((await alone.app([alone.page("/a", { meta })]).entries()).map((entry) => entry.head?.title)).toEqual(["en"]);
});

test("og:locale names the country, and each language can have another", () => {
	const locales = ["es", "en", "es-419", "pt-BR", "ar", "zh-Hant", "en-GB", "en-001", "es-AR"] as const;
	const site = defineSite({ ...acme, locales, ogLocale: { "en-GB": "en_IE" } });
	const page = site.page("/[locale]/a", { meta: { title: "T", description: "d" } });
	const read = (locale: (typeof locales)[number]) =>
		/og:locale" content="([^"]*)/.exec(toHtml(page.resolve({ params: { locale } })))?.[1];
	expect(locales.map(read)).toEqual(["es_ES", "en_US", "es_LA", "pt_BR", "ar_AR", "zh_TW", "en_IE", "en_US", "es_AR"]);
});

test("the sitemap can leave the images out", async () => {
	const page = site.page("/a", { meta: { ...text, image: { url: "/og/a", alt: "" } } });
	expect(await site.app([page]).sitemap()).toContain("<image:loc>https://acme.com/og/a");
	const app = site.app([page], { images: false });
	expect(await app.sitemap()).not.toContain("<image:loc>");
	expect((await app.entries())[0]).toMatchObject({ images: [], head: { image: { url: "https://acme.com/og/a" } } });
});

test("each entry reads its own language and URL, and the address arrives untouched everywhere", async () => {
	const site = createSite<Rewritten, Lang>({ ...acme, localize: prefix });
	const meta = (_: void, { locale, url }: { locale: Lang; url: string }) => ({
		title: `${locale} ${url}`,
		description: "d",
	});
	const app = site.app([site.page("/", { meta }), site.page("/privacy", { meta })], { ignore: ["/blog/$slug"] });
	const pages = await app.pages();
	const xml = await app.sitemap();
	expect(pages.map((entry) => entry.head?.title)).toEqual([
		"en https://acme.com/",
		"es https://acme.com/es/",
		"pt-BR https://acme.com/pt-BR/",
		"en https://acme.com/privacy",
		"es https://acme.com/es/privacy",
		"pt-BR https://acme.com/pt-BR/privacy",
	]);
	for (const { loc, head } of pages) {
		expect(head?.canonical).toBe(loc);
		expect(head?.tags).toContainEqual({ tag: "meta", attrs: { property: "og:url", content: loc } });
		expect(Object.values(head?.languages ?? {})).toContain(loc);
		expect(xml).toContain(`<loc>${loc}</loc>`);
	}
});
