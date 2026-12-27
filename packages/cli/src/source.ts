import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, relative } from "node:path";
import { isDynamic, toRegExp } from "@anyseo/core/check";

export interface Definition {
	route: string;
	file: string;
}
const SKIP = new Set(["node_modules", "dist", "build", "out", "coverage", "public"]);
const CALL = /\.page\(\s*(["'`])(\/[^"'`]*)\1/g;

/** Finds every `site.page("/route"` without running the project: it is what gives each issue a file. */
export async function findDefinitions(root: string): Promise<Definition[]> {
	const found: Definition[] = [];
	const walk = async (directory: string, depth: number): Promise<void> => {
		if (depth > 8) return;
		// A folder this user cannot open has no page of the project.
		const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
		// Another package has its own routes.
		if (depth && entries.some((entry) => entry.name === "package.json")) return;
		await Promise.all(
			entries.map(async (entry) => {
				const path = join(directory, entry.name);
				if (entry.isDirectory())
					return entry.name.startsWith(".") || SKIP.has(entry.name) ? undefined : walk(path, depth + 1);
				if (!/\.(ts|tsx|js|jsx|mts|mjs)$/.test(entry.name) || /\.(test|spec|test-d|d)\.\w+$/.test(entry.name)) return;
				const code = await readFile(path, "utf8").catch(() => "");
				for (const match of code.matchAll(CALL)) {
					const line = code.slice(0, match.index).split("\n").length;
					found.push({ route: match[2] as string, file: `${relative(root, path)}:${line}` });
				}
			}),
		);
	};
	// These hold the whole computer, not a project.
	if (root !== homedir() && root !== dirname(root)) await walk(root, 0);
	// A static route wins over a dynamic one that also matches.
	return found.sort((a, b) => Number(isDynamic(a.route)) - Number(isDynamic(b.route)) || a.file.localeCompare(b.file));
}
const languages = new Intl.DisplayNames("en", { type: "language", fallback: "none" });
const isLanguage = (code: string) => {
	try {
		return !!languages.of(code);
	} catch {
		return false;
	}
};
export const locate = (definitions: readonly Definition[], path: string) => {
	const [address = ""] = path.split("?");
	const find = (wanted: string) => definitions.find(({ route }) => toRegExp(route).test(wanted));
	const [, first = "", rest] = /^\/([^/]+)(.*)$/.exec(address) ?? [];
	// The site may take the language out of the URL before the router reads it: `/es/about` is `/about`.
	return find(address) ?? (isLanguage(first) ? find(rest || "/") : undefined);
};
