import type { Resolved, Tag } from "./types";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char] as string);
/** JSON that cannot close its own `<script>`. */
export const jsonLd = (json: unknown) => JSON.stringify(json).replace(/</g, "\\u003c");

const one = (tag: Tag) => {
	if (tag.tag === "title") return `<title>${escapeHtml(tag.text)}</title>`;
	if (tag.tag === "jsonld") return `<script type="application/ld+json">${jsonLd(tag.json)}</script>`;
	const attrs = Object.entries(tag.attrs).map(([name, value]) => `${name}="${escapeHtml(String(value))}"`);
	return `<${tag.tag} ${attrs.join(" ")}>`;
};
/** The head as HTML, escaped. */
export const toHtml = (head: Pick<Resolved, "tags">) => head.tags.map(one).join("\n");
