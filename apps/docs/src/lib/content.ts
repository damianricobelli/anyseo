import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { changelog } from "./changelog";
import { FRAMEWORKS, type FrameworkId } from "./frameworks";
import { CORE, idOf, VERSIONS } from "./versions";

/**
 * Writes the docs of each framework from one source.
 *
 * content/<version>/shared/*.mdx      a page of every framework
 * content/<version>/frameworks/*.mdx  what only that framework has, in sections that the shared pages place
 * content/<version>/core/*.mdx        the pages with no framework
 *
 * In a shared page:
 *   {{name}} {{id}} {{package}} {{seo}} {{server}} {{from}} {{sample}}   what changes with the framework
 *   {{/blog/[slug]}}                                       a route, as its router writes it
 *   <Only is="nuxt vue"> … </Only>, or not="…"             a part for some of them
 *   <Part name="Install" />                                a section of the framework's file
 *   [Languages](/docs/languages/)                          the same page of this framework, or of the core
 *
 * Nothing of another framework reaches a page: not its HTML, its search results nor its Markdown.
 */
const FILES: Record<FrameworkId, { seo: string; server: string; from?: string; route?: (name: string) => string }> = {
	next: { seo: "seo.ts", server: "seo.server.ts" },
	nuxt: { seo: "shared/seo.ts", server: "server/seo.ts", from: "../shared/seo", route: (name) => `:${name}()` },
	tanstack: { seo: "src/seo.ts", server: "src/seo.server.ts", route: (name) => `$${name}` },
	"react-router": { seo: "app/seo.ts", server: "app/seo.server.ts", route: (name) => `:${name}` },
	svelte: { seo: "src/lib/seo.ts", server: "src/lib/server/seo.ts", from: "#lib/seo.ts" },
	astro: { seo: "src/seo.ts", server: "src/seo.server.ts" },
	angular: { seo: "src/app/seo.ts", server: "src/app/seo.server.ts", route: (name) => `:${name}` },
	vue: { seo: "src/seo.ts", server: "src/seo.server.ts", route: (name) => `:${name}` },
};
const COMPONENTS = {
	Command: "Command",
	Lab: "Lab",
	Validator: "Validator",
	Rules: "Rules.astro",
};

/** The `## ` sections of a file, without what looks like one inside a code block. */
const sections = (body: string) => {
	const found: Record<string, string> = {};
	let name = "";
	let fenced = false;
	for (const line of body.split("\n")) {
		if (line.startsWith("```")) fenced = !fenced;
		if (!fenced && line.startsWith("## ")) {
			name = line.slice(3);
			found[name] = "";
		} else if (name) found[name] += `${line}\n`;
	}
	return found;
};
const split = (text: string) => {
	const [, front = "", body = ""] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
	return { front, body };
};
const list = async (folder: string) => (await readdir(folder)).filter((file) => file.endsWith(".mdx"));

interface Place {
	version: string;
	scope: string;
	/** The pages this scope and the core have, to find where a link goes. */
	own: Set<string>;
	core: Set<string>;
	file: string;
}
const finish = (text: string, { version, scope, own, core, file }: Place) => {
	const linked = text.replace(/\]\(\/docs\/([\w-]*)\/?(#[\w-]*)?\)/g, (_, page: string, hash = "") => {
		const to = FRAMEWORKS.some(({ id }) => id === page)
			? idOf(version, page)
			: own.has(page)
				? idOf(version, scope, page)
				: core.has(page)
					? idOf(version, CORE, page)
					: undefined;
		if (!to) throw new Error(`${file}: no page for the link /docs/${page}/`);
		return `](/docs/${to}/${hash})`;
	});
	const left = linked.match(/\{\{[\w/][^\s}]*\}\}|<\/?(?:Only|Part)\b.*/);
	if (left) throw new Error(`${file}: nothing replaced ${left[0]}`);
	const { front, body } = split(linked);
	const imports = Object.entries(COMPONENTS)
		.filter(([name]) => body.includes(`<${name} `))
		.map(([name, path]) => `import ${name} from "@/components/${path}";\n`)
		.join("");
	return `---\n${front}\n---\n\n${imports}\n${body.replace(/\n{3,}/g, "\n\n").trim()}\n`;
};

const forFramework = (text: string, id: FrameworkId, own: string, file: string) => {
	const framework = FRAMEWORKS.find((item) => item.id === id);
	if (!framework) throw new Error(id);
	const { seo, server, from = "./seo", route = (name: string) => `[${name}]` } = FILES[id];
	const parts = sections(split(own).body);
	const words: Record<string, string> = {
		id,
		seo,
		server,
		from,
		name: framework.name,
		package: `@anyseo/${id}`,
		about: split(own).front.match(/^description: "(.*)"$/m)?.[1] ?? "",
		testFrom: from === "./seo" ? "./seo" : from === "#lib/seo.ts" ? from : "./seo",
		serverFrom: id === "svelte" ? "#lib/server/seo.ts" : id === "nuxt" ? "../server/seo" : "./seo.server",
		sample: `\`\`\`${framework.page.lang} title="${framework.page.file}"\n${framework.page.code}\n\`\`\``,
	};
	return text
		.replace(/^<Only (is|not)="([^"]+)">\n([\s\S]*?)^<\/Only>\n/gm, (_, how, ids: string, inside) =>
			ids.split(" ").includes(id) === (how === "is") ? inside : "",
		)
		.replace(/^<Part name="([^"]+)"( optional)? \/>$/gm, (_, name: string, optional) => {
			const part = parts[name];
			if (!part && !optional) throw new Error(`${file}: ${id} has no section "${name}"`);
			return part?.trim() ?? "";
		})
		.replace(/\{\{(\/[^}]*)\}\}/g, (_, path: string) => path.replace(/\[(\w+)\]/g, (_all, name) => route(name)))
		.replace(/\{\{(\w+)\}\}/g, (all, word: string) => words[word] ?? all);
};

/** Writes every page in `out` and returns nothing: Astro reads that folder as any other collection. */
export async function writeDocs(docs: string, out: string) {
	const pages = new Map<string, string>();
	const add = (version: string, scope: string, page: string, text: string) =>
		pages.set(join(version, scope, page), text);

	for (const version of VERSIONS) {
		const folder = join(docs, "content", version);
		const name = (file: string) => file.replace(/\.mdx$/, "");
		const [shared, core] = await Promise.all(["shared", "core"].map((kind) => list(join(folder, kind))));
		if (!shared || !core) throw new Error(folder);
		const own = new Set([...shared.map(name), "changelog"]);
		const cores = new Set([...core.map(name), "changelog"]);
		for (const file of core) {
			const text = await readFile(join(folder, "core", file), "utf8");
			add(version, CORE, file, finish(text, { version, scope: CORE, own: cores, core: cores, file }));
		}
		add(version, CORE, "changelog.md", await changelog(join(docs, "../.."), version));
		for (const { id } of FRAMEWORKS) {
			const framework = await readFile(join(folder, "frameworks", `${id}.mdx`), "utf8");
			for (const file of shared) {
				const text = forFramework(await readFile(join(folder, "shared", file), "utf8"), id, framework, file);
				add(version, id, file, finish(text, { version, scope: id, own, core: cores, file: `${id}/${file}` }));
			}
			add(version, id, "changelog.md", await changelog(join(docs, "../.."), version, id));
		}
	}
	const old = await readdir(out, { recursive: true, withFileTypes: true }).catch(() => []);
	for (const file of old) {
		const path = join(file.parentPath, file.name);
		if (file.isFile() && !pages.has(relative(out, path))) await rm(path);
	}
	for (const [path, text] of pages) {
		const file = join(out, path);
		if ((await readFile(file, "utf8").catch(() => undefined)) === text) continue;
		await mkdir(dirname(file), { recursive: true });
		await writeFile(file, text);
	}
}
