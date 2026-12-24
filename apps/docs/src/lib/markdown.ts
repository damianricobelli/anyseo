import type { CollectionEntry } from "astro:content";
import { DIFF_RULES, RULES } from "@anyseo/cli/engine";

const rules = (of: typeof RULES | typeof DIFF_RULES) =>
	Object.values(of)
		.map(
			({ code, severity, message, fix }) =>
				`### ${code}\n\n${severity === "error" ? "Error" : "Warning"}: ${message}\n\nFix: ${fix}`,
		)
		.join("\n\n");

/** A page as plain Markdown, which is what agents read: its components become what they show. */
export const toMarkdown = ({ body, data }: CollectionEntry<"docs">) => {
	const text = (body ?? "")
		.replace(/^import .* from "@\/.*\n/gm, "")
		.replace(
			/^<Command .*?(add|dev|run)="([^"]+)" \/>$/gm,
			(_, kind, what) =>
				`\`\`\`bash\n${{ add: "npm install", dev: "npm install --save-dev", run: "npx" }[kind as "add"]} ${what}\n\`\`\``,
		)
		.replace(/^<Rules( of="diff")? \/>$/gm, (_, diff) => rules(diff ? DIFF_RULES : RULES))
		.replace(/^## (?:Try|See) .*\n\n.*\n\n<[A-Z].*\/>\n\n/gm, "")
		.replace(/^<[A-Z][^>]*\/>\n?/gm, "")
		.trim();
	return `# ${data.title}\n\n${data.description}\n\n${text}\n`;
};
