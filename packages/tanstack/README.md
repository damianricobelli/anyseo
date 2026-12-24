<p align="center">
  <a href="https://anyseo.vercel.app"><img src="https://anyseo.vercel.app/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="600" /></a>
</p>

# @anyseo/tanstack

Typesafe SEO for TanStack Router and Start: your loader's data becomes the head, sitemap, hreflang and JSON-LD, from one typed definition per page. A route without SEO does not compile.

```bash
npm install @anyseo/tanstack
npx @anyseo/cli init
```

`init` finds TanStack Router and Start in your project and writes the first files. It never overwrites one of yours.

## In a route

```tsx title="src/routes/blog.$slug.tsx"
import { createFileRoute } from "@tanstack/react-router";
import { blogPost } from "../seo";

export const Route = createFileRoute("/blog/$slug")({
	loader: async ({ params }) => ({ post: await getPost(params.slug) }),
	head: blogPost.head,
	component: Page,
});
```

`head` receives what `loader` returns. If the loader returns something else, the route does not compile.

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.vercel.app/docs/v0/tanstack/installation/).

## What you get

- **Nothing forgotten.** anyseo reads the routes of your project, and the typecheck names the one without SEO: `Route without SEO: /about`.
- **One source.** Title, canonical, social tags, JSON-LD and sitemap come from the same definition, so they cannot disagree. A draft gets its `noindex` and leaves the sitemap in one line.
- **Your data, already loaded.** It never fetches. It takes what the page has and checks its type.
- **Any number of languages.** Every version links to all the others, in the head and in the sitemap.

## Requirements

`@tanstack/react-router` ^1.170.0

## Check what you publish

```bash
npx @anyseo/cli check                         # the build, or any URL
npx @anyseo/cli diff https://your-site.com    # what this release would lose in search
```

[Guide for TanStack Router and Start](https://anyseo.vercel.app/docs/v0/tanstack/) · [API](https://anyseo.vercel.app/docs/v0/tanstack/api/) · [What each framework lets through](https://anyseo.vercel.app/audit/)

MIT
