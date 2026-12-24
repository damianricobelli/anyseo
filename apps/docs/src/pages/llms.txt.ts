import { getEntry } from "astro:content";
import type { APIRoute } from "astro";
import { NAV } from "../lib/nav";
import { home } from "../seo";

export const GET: APIRoute = async () => {
	const groups = await Promise.all(
		NAV.map(async ({ title, items }) => {
			const entries = await Promise.all(items.map((id) => getEntry("docs", id)));
			return `## ${title}\n\n${entries.map((entry) => entry && `- [${entry.data.title}](https://anyseo.dev/docs/${entry.id}.md): ${entry.data.description}`).join("\n")}`;
		}),
	);
	return new Response(`# anyseo\n\n> ${home.resolve().description}\n\n${groups.join("\n\n")}\n`, {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
};
