<script>
const product = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: "The chair" });
</script>

<svelte:head>
	<title>The chair</title>
	<meta name="description" content="One chair, made well." />
	{@html `<script type="application/ld+json">${product}</` + "script>"}
</svelte:head>

<h1>The chair</h1>
