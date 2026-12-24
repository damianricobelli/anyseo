import { type CollectionEntry, getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { toMarkdown } from "../../lib/markdown";

export const getStaticPaths = async () =>
	(await getCollection("docs")).map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
export const GET: APIRoute<{ entry: CollectionEntry<"docs"> }> = ({ props }) =>
	new Response(toMarkdown(props.entry), { headers: { "content-type": "text/markdown; charset=utf-8" } });
