import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration, IntegrationResolvedRoute } from "astro";

type Route = Pick<IntegrationResolvedRoute, "pattern" | "params" | "type" | "origin">;

/** The route map Astro does not publish, as types. */
export function routeTypes(routes: readonly Route[]): string {
	const lines = routes
		.filter((route) => route.type === "page" && route.origin === "project" && !/^\/(404|500)$/.test(route.pattern))
		.map((route) => {
			const params = route.params.map((param) =>
				param.startsWith("...") ? `${JSON.stringify(param.slice(3))}?: string` : `${JSON.stringify(param)}: string`,
			);
			return `\t\t\t${JSON.stringify(route.pattern)}: ${params.length ? `{ ${params.join("; ")} }` : "{}"};`;
		})
		.sort();
	return `import "@anyseo/astro";\ndeclare module "@anyseo/astro" {\n\tinterface Register {\n\t\troutes: {\n${lines.join("\n")}\n\t\t};\n\t}\n}\n`;
}

/** Keeps the page types in step with `src/pages`. */
export default function anyseo(): AstroIntegration {
	let routes: readonly Route[] = [];
	let file: URL | undefined;
	const write = async () => {
		if (!file) return;
		const path = fileURLToPath(new URL("./map.d.ts", file));
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, routeTypes(routes));
	};
	return {
		name: "@anyseo/astro",
		hooks: {
			"astro:routes:resolved": async (options) => {
				routes = options.routes;
				await write();
			},
			"astro:config:done": async ({ injectTypes }) => {
				// Astro writes this file again after the routes are known, so it only points at ours.
				file = injectTypes({ filename: "routes.d.ts", content: '/// <reference path="./map.d.ts" />\n' });
				await write();
			},
		},
	};
}
