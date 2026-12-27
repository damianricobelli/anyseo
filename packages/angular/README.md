<p align="center">
  <a href="https://anyseo.vercel.app"><img src="https://anyseo.vercel.app/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="600" /></a>
</p>

# @anyseo/angular

Typesafe SEO for Angular: title, tags, sitemap, hreflang and JSON-LD from one typed definition per page. A route without SEO does not compile.

```bash
npm install @anyseo/angular
npx @anyseo/cli init
```

`init` finds Angular in your project and writes the first files. It never overwrites one of yours.

## Define each page once

```ts
// seo.ts
import { defineSite } from "@anyseo/angular";

export const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	title: (page) => `${page} · Acme`,
});

export const blogPost = site.page("/blog/:slug", {
	meta: ({ post }: { post: Post }) =>
		post.draft
			? { index: false, title: post.title }
			: { title: post.title, description: post.excerpt, type: "article" },
});
```

`site.app([…])` joins your pages and answers `/sitemap.xml` and `/robots.txt`: see [Get started](https://anyseo.vercel.app/docs/v0/angular/installation/).

## In a component

```ts
@Component({ template: "<h1>{{ post().title }}</h1>" })
export class Post {
	readonly slug = input.required<string>();
	readonly post = computed(() => getPost(this.slug()));

	constructor() {
		blogPost.useSeo(() => ({ params: { slug: this.slug() }, data: { post: this.post() } }));
	}
}
```

It follows the signals it reads.

## What you get

- **Nothing forgotten.** anyseo reads the routes of your project, and the typecheck names the one without SEO: `Route without SEO: /about`.
- **One source.** Title, canonical, social tags, JSON-LD and sitemap come from the same definition, so they cannot disagree. A draft gets its `noindex` and leaves the sitemap in one line.
- **Your data, already loaded.** It never fetches. It takes what the page has and checks its type.
- **Any number of languages.** Every version links to all the others, in the head and in the sitemap. The language can be in the route, or only in the URL: a prefix, a domain or a translated path. See [Languages](https://anyseo.vercel.app/docs/v0/angular/languages/).

## Requirements

`@angular/core` ^22.0.0, `@angular/platform-browser` ^22.0.0

## Check what you publish

```bash
npx @anyseo/cli check                         # the build, or any URL
npx @anyseo/cli diff https://your-site.com    # what this release would lose in search
```

[Guide for Angular](https://anyseo.vercel.app/docs/v0/angular/) · [API](https://anyseo.vercel.app/docs/v0/angular/api/) · [What each framework lets through](https://anyseo.vercel.app/audit/)

MIT
