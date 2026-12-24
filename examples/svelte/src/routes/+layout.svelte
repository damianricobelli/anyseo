<script lang="ts">
import { onEdit } from "@examples/data";
import { onMount } from "svelte";
import { invalidateAll } from "$app/navigation";
import { resolve } from "$app/paths";

const { children } = $props();
onMount(() => onEdit(invalidateAll));
</script>

<nav><a href={resolve("/" as "/")}>Home</a> <a href={resolve("/about" as "/")}>About</a> <a href={resolve("/chair" as "/")}>Chair</a> <a href={resolve("/en/guide" as "/")}>Guide</a> <a href={resolve("/es/guide" as "/")}>Guía</a> <a href={resolve("/blog/hello" as "/")}>Hello</a> <a href={resolve("/blog/chairs" as "/")}>Chairs</a> <a href={resolve("/blog/secret" as "/")}>Draft</a> </nav>
{@render children()}
