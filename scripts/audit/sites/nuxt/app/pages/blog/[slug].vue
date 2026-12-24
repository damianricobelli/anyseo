<script setup lang="ts">
const slug = String(useRoute().params.slug);
useSeoMeta({ title: slug, description: `About ${slug}`, robots: slug === "secret" ? "noindex" : undefined });
</script>

<template>
	<h1>Post</h1>
</template>
