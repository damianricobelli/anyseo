// Node only: write what a static host needs next to an already built site.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { escapeHtml, toHtml } from "./html";
import type { App, Resolved } from "./types";

/** A title, meta or link, whatever quotes it uses and whatever is inside them. */
const TAG = /<(title|meta|link)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>(?:[^<]*<\/title>)?/gi;
const MARK = ["<!--anyseo-->", "<!--/anyseo-->"] as const;
const attribute = (attrs: string, name: string) =>
	new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i")
		.exec(attrs)
		?.slice(1)
		.find(Boolean)
		?.toLowerCase() ?? "";

/** Tags the head owns. Anything else in the template, like styles, icons or feeds, stays. */
const owned = (tag: string, attrs: string) => {
	if (tag === "title") return true;
	if (tag === "meta") {
		const name = attribute(attrs, "name") || attribute(attrs, "property");
		return name === "description" || name === "robots" || /^(og|twitter):/.test(name);
	}
	const rel = attribute(attrs, "rel");
	return rel === "canonical" || (rel === "alternate" && !!attribute(attrs, "hreflang"));
};

export const withHead = (template: string, head: Resolved) => {
	const end = template.search(/<\/head>/i);
	if (end < 0) return template;
	// A second run replaces what the first one wrote.
	const before = template
		.slice(0, end)
		.replace(/<!--anyseo-->[\s\S]*?<!--\/anyseo-->\n?/g, "")
		.replace(/<html\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i, (all, attrs: string) =>
			head.locale
				? `<html lang="${escapeHtml(head.locale)}"${attrs.replace(/\s+lang\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+)/i, "")}>`
				: all,
		)
		.replace(TAG, (all, tag: string, attrs: string) => (owned(tag.toLowerCase(), attrs) ? "" : all));
	return `${before}${MARK[0]}${toHtml(head)}${MARK[1]}\n${template.slice(end)}`;
};

export interface EmitOptions {
	/** Write one HTML per page from `index.html`, for apps rendered in the browser. */
	html?: boolean;
}

/** Hosts look files up by their decoded name. A slash or dots inside a parameter stay encoded. */
const folders = (path: string) =>
	path
		.split("/")
		.filter(Boolean)
		.map((part) => {
			const name = decodeURIComponent(part);
			return /[\\/]|^\.+$/.test(name) ? part : name;
		});

/** Writes sitemap.xml, robots.txt and, with `html`, one file per page. Returns the paths it wrote. */
export async function emit(app: App, directory: string, options: EmitOptions = {}): Promise<string[]> {
	const files = new Map<string, string>();
	const index = await app.sitemap();
	files.set("sitemap.xml", index);
	if (index.includes("<sitemapindex")) {
		const parts = index.match(/<sitemap>/g)?.length ?? 0;
		for (let part = 1; part <= parts; part++) files.set(`sitemap-${part}.xml`, await app.sitemap(part));
	}
	files.set("robots.txt", app.robots());
	if (options.html) {
		const template = await readFile(join(directory, "index.html"), "utf8");
		for (const page of await app.pages()) {
			if (page.head) files.set(join(...folders(page.path), "index.html"), withHead(template, page.head));
		}
	}
	for (const [file, content] of files) {
		const target = join(directory, file);
		await mkdir(dirname(target), { recursive: true });
		await writeFile(target, content);
	}
	return [...files.keys()];
}
