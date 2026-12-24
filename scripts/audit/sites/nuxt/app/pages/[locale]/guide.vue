<script setup lang="ts">
const en = useRoute().params.locale === "en";
useSeoMeta({ title: en ? "Guide" : "Guía", description: en ? "Look after your chair." : "Cuida tu silla." });
if (en) useHead({ link: [{ rel: "alternate", hreflang: "es", href: "https://acme.com/es/guide" }] });
</script>

<template>
	<h1>Guide</h1>
</template>
