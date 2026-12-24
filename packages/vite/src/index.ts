import type { App } from "@anyseo/core";
import { type EmitOptions, emit } from "@anyseo/core/node";
import { type Plugin, type ResolvedConfig, runnerImport } from "vite";

export interface Options extends EmitOptions {
	/** The file that exports `app`. */
	app?: string;
}

/**
 * For apps rendered in the browser: after the build, one HTML per page with its
 * own head, plus sitemap.xml and robots.txt. Bots that run no JavaScript then
 * read the right title, though not your content.
 */
export default function anyseo({ app: file = "./src/seo.server.ts", html = true }: Options = {}): Plugin {
	let config: ResolvedConfig;
	return {
		name: "anyseo",
		apply: "build",
		configResolved(resolved) {
			config = resolved;
		},
		closeBundle: {
			order: "post",
			sequential: true,
			async handler() {
				if (config.build.ssr) return;
				const { module } = await runnerImport<{ app: App }>(file, {
					root: config.root,
					resolve: { alias: config.resolve.alias },
					mode: config.mode,
				});
				if (!module.app) throw new Error(`[anyseo] ${file} does not export "app".`);
				const files = await emit(module.app, new URL(`${config.build.outDir}/`, `file://${config.root}/`).pathname, {
					html,
				});
				config.logger.info(
					`[anyseo] ${files.length} files: ${html ? "one HTML per page, " : ""}sitemap.xml and robots.txt`,
				);
			},
		},
	};
}
