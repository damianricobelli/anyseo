# @anyseo/vue

Typed SEO for Vue Router, on top of Unhead: one definition per page.

```bash
npm install @anyseo/vue @anyseo/vite @unhead/vue
npx anyseo init
```

`init` finds Vue in your project and writes the first files. It never overwrites one of yours.

## In a page

```vue title="src/pages/blog/[slug].vue"
<script setup lang="ts">
import { useRoute } from "vue-router";
import { blogPost } from "../../seo";

const { params } = useRoute("/blog/[slug]");
const post = usePost(params.slug);

blogPost.useSeo(() => ({ params, data: post.value && { post: post.value } }));
</script>
```

The definition lives in one file, next to your other pages: see [Get started](https://anyseo.dev/docs/v0/vue/installation/).

## Requirements

`@unhead/vue` ^3.0.0, `vue` ^3.5.0, `vue-router` ^5.0.0

[Guide for Vue](https://anyseo.dev/docs/v0/vue/) · [API](https://anyseo.dev/docs/v0/vue/api/) · [What each framework lets through](https://anyseo.dev/audit/)

MIT
