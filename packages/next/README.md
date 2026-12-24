# @anyseo/next

Typed SEO for the Next.js App Router: one definition per page, checked against your own routes.

```bash
npm install @anyseo/next
npx anyseo init
```

`init` finds Next.js in your project and writes the first files. It never overwrites one of yours.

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

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/next/installation/).

## Requirements

`next` >=16.0.0 <17, `react` ^19.0.0

[Guide for Next.js](https://anyseo.dev/docs/v0/next/) · [API](https://anyseo.dev/docs/v0/next/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
