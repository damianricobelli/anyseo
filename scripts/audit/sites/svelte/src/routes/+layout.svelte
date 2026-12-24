<script>
const { children } = $props();
</script>

<nav><a href="/about">About</a> <a href="/chair">Chair</a> <a href="/en/guide">Guide</a> <a href="/es/guide">Guía</a> <a href="/blog/hello">Hello</a> <a href="/blog/secret">Draft</a> <a href="/old">Old</a></nav>
{@render children()}
