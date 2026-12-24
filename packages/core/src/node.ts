// Node only: write what a static host needs next to an already built site.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { toHtml } from "./html";
import type { App, Resolved } from "./types";

/** Tags the head owns. Anything else in the template, like styles or icons, stays. */
const OWNED =
	/<title[^>]*>[\s\S]*?<\/title>|<meta\s[^>]*(?:name|property)="(?:description|robots|og:[^"]*|twitter:[^"]*)"[^>]*>|<link\s[^>]*rel="(?:canonical|alternate)"[^>]*>/gi;

export const withHead = (template: string, head: Resolved) =>
	template.replace(OWNED, "").replace(/<\/head>/i, () => `${toHtml(head)}\n</head>`);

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
