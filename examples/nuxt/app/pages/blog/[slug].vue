<script setup lang="ts">
import { getPost, onEdit } from "@examples/data";
import { blogPost } from "#shared/seo";

const route = useRoute("blog-slug");
const { data: post, refresh } = await useAsyncData(
	() => `post-${route.params.slug}`,
	async () => getPost(route.params.slug),
);
let stop = () => {};
onMounted(() => (stop = onEdit(refresh)));
onUnmounted(() => stop());

blogPost.useSeo(() => ({ params: route.params, data: post.value && { post: post.value } }));
</script>

<template>
	<article v-if="post">
		<h1>{{ post.title }}</h1>
		<p>{{ post.excerpt }}</p>
	</article>
</template>
