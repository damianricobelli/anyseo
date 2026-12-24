<script>
const { params } = $props();
</script>

<svelte:head>
	<title>{params.slug}</title>
	<meta name="description" content="About {params.slug}" />
	{#if params.slug === "secret"}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<h1>Post</h1>
