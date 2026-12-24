import type { CollectionEntry } from "astro:content";

/** A page as plain Markdown, which is what agents read: its components become what they show. */
export const toMarkdown = ({ body, data }: CollectionEntry<"docs">) => {
	const text = (body ?? "")
		.replace(/^import .* from "@\/.*\n/gm, "")
		.replace(
			/^<Command .*?(add|dev|run)="([^"]+)" \/>$/gm,
			(_, kind, what) =>
				`\`\`\`bash\n${{ add: "npm install", dev: "npm install --save-dev", run: "npx" }[kind as "add"]} ${what}\n\`\`\``,
		)
		.replace(/^## (?:Try|See) .*\n\n.*\n\n<[A-Z].*\/>\n\n/gm, "")
		.replace(/^<[A-Z][^>]*\/>\n?/gm, "")
		.trim();
	return `# ${data.title}\n\n${data.description}\n\n${text}\n`;
};
