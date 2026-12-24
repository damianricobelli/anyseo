<script>
const { params } = $props();
</script>

<svelte:head>
	{#if params.locale === "en"}
		<title>Guide</title>
		<meta name="description" content="Look after your chair." />
		<link rel="alternate" hreflang="es" href="https://acme.com/es/guide" />
	{:else}
		<title>Guía</title>
		<meta name="description" content="Cuida tu silla." />
	{/if}
</svelte:head>

<h1>Guide</h1>
