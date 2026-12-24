import { defineCollection } from "astro:content";
import { fileURLToPath } from "node:url";
import { glob, type Loader } from "astro/loaders";
import { z } from "astro/zod";
import { writeDocs } from "./lib/content";

const pages = glob({ pattern: "**/*.{md,mdx}", base: ".docs" });
/** Writes the pages of each framework before Astro reads them, and again when a source changes. */
const docs: Loader = {
	name: "docs",
	async load(context) {
		const root = fileURLToPath(context.config.root);
		const write = () => writeDocs(root, `${root}/.docs`);
		await write();
		await pages.load(context);
		context.watcher?.add(`${root}/content`);
		context.watcher?.on("all", (_event, file) => {
			if (file.startsWith(`${root.replace(/\/$/, "")}/content/`))
				write().catch((error) => context.logger.error(String(error)));
		});
	},
};
export const collections = {
	docs: defineCollection({
		loader: docs,
		/** `title` is what the page shows and `search` what a search result does, where the framework has to be named. */
		schema: z.object({ title: z.string(), description: z.string(), search: z.string().optional() }),
	}),
};
