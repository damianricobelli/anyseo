<script setup lang="ts">
import { guide } from "#shared/seo";

const { params } = useRoute("locale-guide");
guide.useSeo(() => ({ params }));
</script>

<template>
	<h1>Guide</h1>
</template>
