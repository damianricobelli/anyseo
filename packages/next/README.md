<p align="center">
  <a href="https://anyseo.vercel.app"><img src="https://anyseo.vercel.app/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="600" /></a>
</p>

# @anyseo/next

Typesafe SEO for the Next.js App Router: metadata, sitemap, hreflang and JSON-LD from one typed definition per page. A route without SEO does not compile.

```bash
npm install @anyseo/next
npx @anyseo/cli init
```

`init` finds Next.js in your project and writes the first files. It never overwrites one of yours.

## Define each page once

```ts
// seo.ts
import { defineSite } from "@anyseo/next";

export const site = defineSite({
	url: "https://acme.com",
	name: "Acme",
	title: (page) => `${page} · Acme`,
});

export const blogPost = site.page("/blog/[slug]", {
	meta: ({ post }: { post: Post }) =>
		post.draft
			? { index: false, title: post.title }
			: { title: post.title, description: post.excerpt, type: "article" },
});
```

`site.app([…])` joins your pages and answers `/sitemap.xml` and `/robots.txt`: see [Get started](https://anyseo.vercel.app/docs/v0/next/installation/).

## In a page

```tsx title="app/blog/[slug]/page.tsx"
import { cache } from "react";
import { blogPost } from "../../../seo";

const load = cache(async (slug: string) => ({ post: await getPost(slug) }));

export const generateMetadata = blogPost.metadata(({ slug }) => load(slug));

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
	const { post } = await load((await params).slug);
	return <h1>{post.title}</h1>;
}
```

`cache` makes the page and its metadata share one query.

## What you get

- **Nothing forgotten.** anyseo reads the routes of your project, and the typecheck names the one without SEO: `Route without SEO: /about`.
- **One source.** Title, canonical, social tags, JSON-LD and sitemap come from the same definition, so they cannot disagree. A draft gets its `noindex` and leaves the sitemap in one line.
- **Your data, already loaded.** It never fetches. It takes what the page has and checks its type.
- **Any number of languages.** Every version links to all the others, in the head and in the sitemap. The language can be in the route, or only in the URL: a prefix, a domain or a translated path. See [Languages](https://anyseo.vercel.app/docs/v0/next/languages/).

## Requirements

`next` >=16.0.0 <17, `react` ^19.0.0

## Check what you publish

```bash
npx @anyseo/cli check                         # the build, or any URL
npx @anyseo/cli diff https://your-site.com    # what this release would lose in search
```

[Guide for Next.js](https://anyseo.vercel.app/docs/v0/next/) · [API](https://anyseo.vercel.app/docs/v0/next/api/) · [What each framework lets through](https://anyseo.vercel.app/audit/)

MIT
