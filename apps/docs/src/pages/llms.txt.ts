import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { menu, nameOf, SCOPES } from "../lib/nav";
import { CORE } from "../lib/versions";
import { home } from "../seo";

export const GET: APIRoute = async () => {
	const all = await getCollection("docs");
	const groups = [CORE, ...SCOPES.filter((scope) => scope !== CORE)].map((scope) => {
		const own = menu(all, scope)
			.flatMap((group) => group.items)
			.filter((item) => item.id.split("/")[1] === scope);
		const lines = own.map(({ id, title }) => {
			const about = all.find((entry) => entry.id === id)?.data.description;
			return `- [${title}](https://anyseo.vercel.app/docs/${id}.md): ${about}`;
		});
		return `## ${nameOf(scope)}\n\n${lines.join("\n")}`;
	});
	const intro = "Each framework has its own docs. Read the section of the one in the project, and the first one.";
	return new Response(`# anyseo\n\n> ${home.resolve().description}\n\n${intro}\n\n${groups.join("\n\n")}\n`, {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
};
