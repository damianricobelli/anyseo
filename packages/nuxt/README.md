# @anyseo/nuxt

Typed SEO for Nuxt. Feeds Nuxt SEO the data it does not have, or works on its own.

```bash
npm install @anyseo/nuxt
npx anyseo init
```

`init` finds Nuxt in your project and writes the first files. It never overwrites one of yours.

## In a page

```vue title="app/pages/blog/[slug].vue"
<script setup lang="ts">
import { blogPost } from "#shared/seo";

const { params } = useRoute("blog-slug");
const { data: post } = await useAsyncData(`post-${params.slug}`, () => getPost(params.slug));

blogPost.useSeo(() => ({ params, data: post.value && { post: post.value } }));
</script>
```

It follows the refs it reads. While `post` is empty, the head is the site's name and never `noindex`.

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/nuxt/installation/).

## Requirements

`nuxt` ^4.0.0

[Guide for Nuxt](https://anyseo.dev/docs/v0/nuxt/) · [API](https://anyseo.dev/docs/v0/nuxt/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
