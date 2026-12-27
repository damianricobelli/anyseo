<script lang="ts">
import { type AnyPage, jsonLd, resolveOr } from "@anyseo/core";

let {
	page,
	name,
	params,
	data,
	search,
	locale,
}: { page: AnyPage; name: string; params?: unknown; data?: unknown; search?: unknown; locale?: string } = $props();
const head = $derived(resolveOr(page, { params, data, search, locale }, name));
const scripts = $derived(
	head.tags
		.flatMap((tag) =>
			tag.tag === "jsonld" ? [`<script type="application/ld+json">${jsonLd(tag.json)}<` + "/script>"] : [],
		)
		.join(""),
);
</script>

<svelte:head>
	<title>{head.title}</title>
	{#each head.tags as tag, index (index)}
		{#if tag.tag === "meta"}<meta {...tag.attrs} />{:else if tag.tag === "link"}<link rel={tag.attrs.rel} href={tag.attrs.href} hreflang={tag.attrs.hreflang} />{/if}
	{/each}
	{@html scripts}
</svelte:head>
