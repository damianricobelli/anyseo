<script setup lang="ts">
import { getPost, onEdit } from "@examples/data";
import { onUnmounted, ref } from "vue";
import { useRoute } from "vue-router";
import { blogPost } from "../../seo";

const { params } = useRoute("/blog/[slug]");
const post = ref(getPost(params.slug));
onUnmounted(onEdit(() => (post.value = getPost(params.slug))));

blogPost.useSeo(() => ({ params, data: { post: post.value } }));
</script>

<template>
	<article>
		<h1>{{ post.title }}</h1>
		<p>{{ post.excerpt }}</p>
	</article>
</template>
