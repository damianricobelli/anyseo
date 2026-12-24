<script setup lang="ts">
import { useRoute } from "vue-router";
import { guide } from "../../seo";

const { params } = useRoute("/[locale]/guide");
guide.useSeo(() => ({ params }));
</script>

<template>
	<h1>Guide</h1>
</template>
