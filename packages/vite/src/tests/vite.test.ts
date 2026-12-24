import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { expect, test } from "vitest";
import anyseo from "../index";

test("one HTML per page, with its own head", async () => {
	const root = await mkdtemp(join(tmpdir(), "anyseo-vite-"));
	await writeFile(
		join(root, "index.html"),
		"<!doctype html><html><head><title>Shell</title></head><body></body></html>",
	);
	await writeFile(
		join(root, "seo.server.ts"),
		`import { defineSite } from ${JSON.stringify(new URL("../../../core/src/index.ts", import.meta.url).pathname)};
const site = defineSite({ url: "https://acme.com", name: "Acme" });
export const app = site.app([site.page("/", { meta: { title: "Home", description: "d" } }), site.page("/about", { meta: { title: "About", description: "d" } })] as never);`,
	);
	await build({ root, configFile: false, logLevel: "error", plugins: [anyseo({ app: "./seo.server.ts" })] });
	const read = (file: string) => readFile(join(root, "dist", file), "utf8");
	expect((await read("about/index.html")).match(/<title>.*?<\/title>/g)).toEqual(["<title>About</title>"]);
	expect(await read("sitemap.xml")).toContain("https://acme.com/about");
});
