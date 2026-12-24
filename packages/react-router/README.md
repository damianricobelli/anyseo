# @anyseo/react-router

Typed SEO for React Router in framework mode: meta, canonical and sitemap from one definition per page.

```bash
npm install @anyseo/react-router
npx anyseo init
```

`init` finds React Router in your project and writes the first files. It never overwrites one of yours.

## In a route

```tsx title="app/routes/post.tsx"
import { blogPost } from "../seo";
import type { Route } from "./+types/post";

export const loader = async ({ params }: Route.LoaderArgs) => ({ post: await getPost(params.slug) });
export const meta: Route.MetaFunction = blogPost.meta;
```

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/react-router/installation/).

## Requirements

`react-router` ^8.0.0

[Guide for React Router](https://anyseo.dev/docs/v0/react-router/) · [API](https://anyseo.dev/docs/v0/react-router/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
