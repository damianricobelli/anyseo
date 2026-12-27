<p align="center">
  <a href="https://anyseo.vercel.app"><img src="https://anyseo.vercel.app/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="600" /></a>
</p>

# @anyseo/core

Typesafe SEO without a framework: head, canonical, hreflang, sitemap, robots.txt and JSON-LD from one definition per page. No dependencies.

Use the package of your framework instead, if there is one: it brings this one along and reads your routes. This is for servers, scripts and frameworks without their own package.

```bash
npm install @anyseo/core
```

```ts
import { defineSite, toHtml } from "@anyseo/core";

const site = defineSite({ url: "https://acme.com", name: "Acme" });
const about = site.page("/about", { meta: { title: "About", description: "Who makes the chairs." } });

toHtml(about.resolve()); // <title>About</title> and the rest of the head

const app = site.app([about]);
app.fetch(request); // answers /sitemap.xml and /robots.txt
```

## Languages

Every version of a page links to all the others, in the head and in the sitemap. The language can be a parameter of the route, or only in the URL:

```ts
const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	locales: ["en", "es"],
	defaultLocale: "en",
	locale: () => currentLocale(), // the language being read
	localize: (url, locale) => (locale === "en" ? url : url.replace("acme.com", `acme.com/${locale}`)),
});
```

`localize` can write a prefix, a domain per language or a translated path. See [Languages](https://anyseo.vercel.app/docs/v0/tanstack/languages/).

It runs wherever `Request` and `Response` exist: Node.js, Bun, Deno, Workers.

[Get started](https://anyseo.vercel.app/docs/) · [API](https://anyseo.vercel.app/docs/v0/core/)

MIT
