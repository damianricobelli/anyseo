<script lang="ts">
import { blogPost } from "#lib/seo.ts";

const { params, data } = $props();
</script>

<blogPost.Seo {params} {data} />
<article>
	<h1>{data.post.title}</h1>
	<p>{data.post.excerpt}</p>
</article>
