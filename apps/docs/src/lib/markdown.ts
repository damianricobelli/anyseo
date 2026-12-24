import type { CollectionEntry } from "astro:content";
import { FRAMEWORKS } from "./frameworks";

const samples = () =>
	FRAMEWORKS.map(({ name, page }) => `${name}, \`${page.file}\`:\n\n\`\`\`${page.lang}\n${page.code}\n\`\`\``).join(
		"\n\n",
	);

/** A page as plain Markdown, which is what agents read: its components become what they show. */
export const toMarkdown = ({ body, data }: CollectionEntry<"docs">) => {
	const text = (body ?? "")
		.replace(/^import .* from "\.\.\/.*\n/gm, "")
		.replace(
			/^<Command .*?(add|dev|run)="([^"]+)" \/>$/gm,
			(_, kind, what) =>
				`\`\`\`bash\n${{ add: "npm install", dev: "npm install --save-dev", run: "npx" }[kind as "add"]} ${what}\n\`\`\``,
		)
		.replace(/^<PageCode \/>$/gm, samples)
		.replace(/^## Try .*\n\n.*\n\n<[A-Z].*\/>\n\n/gm, "")
		.replace(/^<[A-Z][^>]*\/>\n?/gm, "")
		.trim();
	return `# ${data.title}\n\n${data.description}\n\n${text}\n`;
};
