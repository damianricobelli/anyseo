# @anyseo/tanstack

Typed SEO for TanStack Router and Start: loader data to head and sitemap, from one definition per page.

```bash
npm install @anyseo/tanstack
npx anyseo init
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

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/tanstack/installation/).

## Requirements

`@tanstack/react-router` ^1.170.0

[Guide for TanStack Router and Start](https://anyseo.dev/docs/v0/tanstack/) · [API](https://anyseo.dev/docs/v0/tanstack/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
