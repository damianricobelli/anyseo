# @anyseo/astro

Typed SEO for Astro, with the route types Astro does not publish.

```bash
npm install @anyseo/astro
npx anyseo init
```

`init` finds Astro in your project and writes the first files. It never overwrites one of yours.

## In a page

```astro title="src/pages/blog/[slug].astro"
---
import { blogPost } from "../../seo";

const { slug } = Astro.params;
const post = await getPost(slug);
---
<html lang="en">
	<head>
		<Fragment set:html={blogPost.head({ params: { slug }, data: { post } })} />
	</head>
</html>
```

`head` returns HTML that is already escaped.

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/astro/installation/).

## Requirements

`astro` ^7.0.0

[Guide for Astro](https://anyseo.dev/docs/v0/astro/) · [API](https://anyseo.dev/docs/v0/astro/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
