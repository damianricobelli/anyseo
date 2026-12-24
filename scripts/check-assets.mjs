// Every file that a page of the docs asks for has to be in the build: a missing stylesheet gives no error.
import { existsSync } from "node:fs";
import { glob, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../apps/docs/dist/", import.meta.url));
const missing = new Set();
let pages = 0;
for await (const page of glob("**/*.html", { cwd: dist, exclude: (name) => name === "live" })) {
	pages++;
	const html = await readFile(dist + page, "utf8");
	for (const [, url] of html.matchAll(
		/(?:href|src|component-url|renderer-url)="(\/[^"#?]+\.(?:css|js|woff2|svg|png))"/g,
	))
		if (!existsSync(dist + url)) missing.add(`${page} asks for ${url}`);
}
if (missing.size) console.error([...missing].join("\n"));
console.log(`${pages} pages, ${missing.size} missing files`);
process.exitCode = pages && !missing.size ? 0 : 1;
