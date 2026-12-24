# @anyseo/svelte

Typed SEO for SvelteKit: one definition per page, checked against your own routes.

```bash
npm install @anyseo/svelte
npx anyseo init
```

`init` finds SvelteKit in your project and writes the first files. It never overwrites one of yours.

## In a page

```svelte title="src/routes/blog/[slug]/+page.svelte"
<script lang="ts">
	import { blogPost } from "#lib/seo.ts";

	const { params, data } = $props();
</script>

<blogPost.Seo {params} {data} />
<h1>{data.post.title}</h1>
```

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/svelte/installation/).

## Requirements

`@sveltejs/kit` ^3.0.0, `svelte` ^5.33.0

[Guide for SvelteKit](https://anyseo.dev/docs/v0/svelte/) · [API](https://anyseo.dev/docs/v0/svelte/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
