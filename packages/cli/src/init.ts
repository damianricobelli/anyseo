import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

interface Setup {
	package: string;
	/** Where the shared and the server-only module go, from the project root. */
	seo: string;
	server: string;
	files?: (from: { src: string; cached: boolean }) => Record<string, string>;
	steps: string[];
}
const home = '{ meta: { title: "Home", description: "What this site is about" } }';
/** With `cacheComponents`, Next prerenders these by itself and rejects `dynamic`. */
const fetcher = (file: string, cached: boolean) =>
	`import { app } from "../../seo.server";\n\n${cached ? "" : 'export const dynamic = "force-static";\n'}export const GET = () => app.fetch("/${file}");\n`;

export const FRAMEWORKS = {
	next: {
		package: "next",
		seo: "seo.ts",
		server: "seo.server.ts",
		files: ({ src, cached }) => ({
			"anyseo-env.d.ts": `// Points at the types Next generates. It does not change when your routes do.\nimport type { AppRoutes, ParamMap } from "./.next/types/routes";\n\ndeclare module "@anyseo/next" {\n\tinterface Register {\n\t\troutes: Pick<ParamMap, AppRoutes>;\n\t}\n}\n`,
			[`${src}app/sitemap.xml/route.ts`]: fetcher("sitemap.xml", cached),
			[`${src}app/robots.txt/route.ts`]: fetcher("robots.txt", cached),
		}),
		steps: [
			"In each page: export const generateMetadata = home.metadata()",
			"Typecheck with: next typegen && tsc --noEmit",
		],
	},
	nuxt: {
		package: "nuxt",
		seo: "shared/seo.ts",
		server: "server/seo.ts",
		steps: ['Add "@anyseo/nuxt/module" to modules in nuxt.config.ts', "In each page: home.useSeo()"],
	},
	tanstack: {
		package: "@tanstack/react-router",
		seo: "src/seo.ts",
		server: "src/seo.server.ts",
		files: () => ({
			"src/routes/sitemap[.]xml.ts": `import { createFileRoute } from "@tanstack/react-router";\n\nexport const Route = createFileRoute("/sitemap.xml")({\n\tserver: { handlers: { GET: async ({ request }) => (await import("../seo.server")).app.fetch(request) } },\n});\n`,
			"src/routes/robots[.]txt.ts": `import { createFileRoute } from "@tanstack/react-router";\n\nexport const Route = createFileRoute("/robots.txt")({\n\tserver: { handlers: { GET: async ({ request }) => (await import("../seo.server")).app.fetch(request) } },\n});\n`,
		}),
		steps: ["In each route: head: home.head"],
	},
	"react-router": {
		package: "react-router",
		seo: "app/seo.ts",
		server: "app/seo.server.ts",
		files: () => ({
			"app/routes/sitemap.ts": `import { app } from "../seo.server";\n\nexport const loader = ({ request }: { request: Request }) => app.fetch(request);\n`,
		}),
		steps: [
			'In app/routes.ts: route("sitemap.xml", "routes/sitemap.ts", { id: "sitemap" }), route("robots.txt", "routes/sitemap.ts", { id: "robots" })',
			"In each route module: export const meta = home.meta",
		],
	},
	svelte: {
		package: "@sveltejs/kit",
		seo: "src/lib/seo.ts",
		server: "src/lib/server/seo.ts",
		files: () => ({
			"src/routes/sitemap.xml/+server.ts": `import { app } from "#lib/server/seo.ts";\n\nexport const prerender = true;\nexport const GET = ({ request }) => app.fetch(request);\n`,
			"src/routes/robots.txt/+server.ts": `import { app } from "#lib/server/seo.ts";\n\nexport const prerender = true;\nexport const GET = ({ request }) => app.fetch(request);\n`,
		}),
		steps: [
			'If package.json has no imports for it: "imports": { "#lib/*": "./src/lib/*" }',
			"In each page: <home.Seo />",
		],
	},
	astro: {
		package: "astro",
		seo: "src/seo.ts",
		server: "src/seo.server.ts",
		files: () => ({
			"src/pages/sitemap.xml.ts": `import type { APIRoute } from "astro";\nimport { app } from "../seo.server";\n\nexport const GET: APIRoute = ({ request }) => app.fetch(request);\n`,
			"src/pages/robots.txt.ts": `import type { APIRoute } from "astro";\nimport { app } from "../seo.server";\n\nexport const GET: APIRoute = ({ request }) => app.fetch(request);\n`,
		}),
		steps: [
			'In astro.config: import anyseo from "@anyseo/astro/integration" and add anyseo() to integrations',
			"In each page's <head>: <Fragment set:html={home.head()} />",
		],
	},
	angular: {
		package: "@angular/core",
		seo: "src/app/seo.ts",
		server: "src/app/seo.server.ts",
		files: () => ({
			"src/anyseo-env.d.ts": `import type { RoutesOf } from "@anyseo/angular";\nimport type { routes } from "./app/app.routes";\n\ndeclare module "@anyseo/angular" {\n\tinterface Register {\n\t\troutes: RoutesOf<typeof routes>;\n\t}\n}\n`,
		}),
		steps: [
			"In app.routes.ts: export const routes = [...] as const satisfies Routes",
			"In each component: constructor() { home.useSeo() }",
			"After ng build: npx @anyseo/cli emit --app src/app/seo.server.ts --out dist/<project>/browser",
		],
	},
	vue: {
		package: "vue-router",
		seo: "src/seo.ts",
		server: "src/seo.server.ts",
		steps: [
			'In vite.config.ts: import anyseo from "@anyseo/vite" and add anyseo() to plugins',
			"In main.ts: app.use(createHead()), from @unhead/vue/client",
			"In each page: home.useSeo()",
		],
	},
} as const satisfies Record<string, Setup>;
export type Framework = keyof typeof FRAMEWORKS;

const START = "<!-- anyseo:start -->";
const END = "<!-- anyseo:end -->";
const agents = (seo: string, server: string) => `${START}
## SEO

Every page is defined once in \`${seo}\`. Head, canonical, sitemap and social tags come from it: do not write them by hand.

- New route: the typecheck fails with \`Route without SEO: /path\`. Add \`site.page("/path", …)\` and put it in \`site.app([…])\`, in \`${server}\`.
- Route with parameters: list its URLs with \`.list()\`, only in \`${server}\`, so the database stays out of the browser.
- Private route: add it to \`ignore\`. A page that must not be indexed: \`index: false\`.
- Done means: the typecheck passes, the site builds and \`npx @anyseo/cli check --json\` exits with 0.
- One page: \`npx @anyseo/cli explain /path --json\`. Full guide: \`node_modules/@anyseo/cli/docs/guide.md\`.
${END}`;

export interface InitOptions {
	root: string;
	framework?: string;
	/** Also write a section in AGENTS.md. Off unless asked. */
	agents?: boolean;
	dryRun?: boolean;
}

export function detect(dependencies: Record<string, string>): Framework[] {
	const order: Framework[] = ["next", "nuxt", "svelte", "astro", "angular", "tanstack", "react-router", "vue"];
	const found = order.filter((name) => FRAMEWORKS[name].package in dependencies);
	return found[0] === "nuxt" ? ["nuxt"] : found;
}

export async function init({ root, framework, agents: withAgents, dryRun }: InitOptions) {
	if (!existsSync(join(root, "package.json")))
		throw new Error(`There is no package.json in ${root}. Run it in the project, or pass --root.`);
	const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
	const dependencies = { ...manifest.dependencies, ...manifest.devDependencies };
	const found = framework ? [framework as Framework] : detect(dependencies);
	const name = found[0];
	if (found.length !== 1 || !name || !Object.hasOwn(FRAMEWORKS, name)) {
		throw new Error(
			`Which framework is it? ${found.length ? `Found ${found.join(", ")}.` : "None found."} Run: anyseo init --framework <${Object.keys(FRAMEWORKS).join("|")}>`,
		);
	}
	const setup: Setup = FRAMEWORKS[name];
	const src = name === "next" && existsSync(join(root, "src/app")) ? "src/" : "";
	const [seo, server] = [src + setup.seo, src + setup.server];
	const from = name === "nuxt" ? "../shared/seo" : name === "svelte" ? "#lib/seo.ts" : "./seo";
	const settings = ["ts", "js", "mjs"].map((extension) => join(root, `next.config.${extension}`)).find(existsSync);
	const cached = name === "next" && !!settings && /cacheComponents\s*:\s*true/.test(await readFile(settings, "utf8"));
	const files: Record<string, string> = {
		[seo]: `import { defineSite } from "@anyseo/${name}";\n\nexport const site = defineSite({\n\turl: "https://example.com", // your production URL\n\tname: "${String(manifest.name ?? "My site").replace(/["\\\n]/g, "")}",\n});\n\nexport const home = site.page("/", ${home});\n`,
		[server]: `// Server only: what reads your database for the sitemap goes here.\nimport { home, site } from "${from}";\n\nexport const app = site.app([home]);\n`,
		...setup.files?.({ src, cached }),
	};
	// Next's own files answer the same addresses, and two of them do not build.
	const rivals =
		name === "next"
			? ["sitemap", "robots"].flatMap((file) =>
					["ts", "js", file === "sitemap" ? "xml" : "txt"]
						.map((extension) => `${src}app/${file}.${extension}`)
						.filter((path) => existsSync(join(root, path))),
				)
			: [];
	const written: string[] = [];
	const kept: string[] = [];
	for (const [file, content] of Object.entries(files)) {
		if (existsSync(join(root, file))) {
			kept.push(file);
			continue;
		}
		written.push(file);
		if (dryRun) continue;
		await mkdir(dirname(join(root, file)), { recursive: true });
		await writeFile(join(root, file), content);
	}
	if (withAgents) {
		const path = join(root, "AGENTS.md");
		const old = existsSync(path) ? await readFile(path, "utf8") : "";
		const section = agents(seo, server);
		const [start, end] = [old.indexOf(START), old.indexOf(END)];
		const next =
			start >= 0 && end > start
				? old.slice(0, start) + section + old.slice(end + END.length)
				: `${old && `${old.trimEnd()}\n\n`}${section}\n`;
		(next === old ? kept : written).push("AGENTS.md");
		if (next !== old && !dryRun) await writeFile(path, next);
	}
	const wanted = [`@anyseo/${name}`, "@anyseo/cli", ...(name === "vue" ? ["@anyseo/vite", "@unhead/vue"] : [])].filter(
		(item) => !(item in dependencies),
	);
	const manager =
		["pnpm-lock.yaml", "yarn.lock", "bun.lock"].find((file) => existsSync(join(root, file)))?.split(/[-.]/)[0] ?? "npm";
	return {
		framework: name,
		written,
		kept,
		install: wanted.length ? `${manager} ${manager === "npm" ? "install" : "add"} ${wanted.join(" ")}` : null,
		next: [...rivals.map((file) => `Delete ${file}: the new route answers the same address`), ...setup.steps],
	};
}
