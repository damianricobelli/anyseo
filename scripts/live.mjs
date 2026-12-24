// Builds every example under /live/<name>/ and puts it in the docs, so each page
// of the docs can open the real framework in an isolated frame.
//
//   node scripts/live.mjs            all of them
//   node scripts/live.mjs vue astro  only these
import { spawn } from "node:child_process";
import { cp, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const OUTPUT = {
	next: "out",
	nuxt: ".output/public",
	tanstack: "dist/client",
	"react-router": "build/client/live/react-router",
	svelte: "build",
	astro: "dist",
	angular: "dist/browser",
	vue: "dist",
};
const root = fileURLToPath(new URL("..", import.meta.url));
const queue = Object.keys(OUTPUT).filter((name) => process.argv.length < 3 || process.argv.includes(name));
let failed = false;

function build(name) {
	const base = `/live/${name}`;
	// On a host such as Vercel, some frameworks notice it and write another kind of output.
	const env = Object.fromEntries(
		Object.entries(process.env).filter(([key]) => !/^(VERCEL|NOW_|NITRO_|NETLIFY|CF_PAGES)/.test(key)),
	);
	Object.assign(env, { CI: "1", EXAMPLE_BASE: base });
	const command =
		name === "angular"
			? `ng build --base-href ${base}/ && anyseo emit --app src/app/seo.server.ts --out dist/browser`
			: "pnpm run build";
	return new Promise((resolve) => {
		const child = spawn("pnpm", ["exec", "sh", "-c", command], {
			cwd: `${root}examples/${name}`,
			env,
			stdio: ["ignore", "pipe", "pipe"],
		});
		let log = "";
		for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => (log += data));
		child.on("close", (code) => resolve({ code, log }));
	});
}
await Promise.all(
	Array.from({ length: 3 }, async () => {
		for (let name = queue.shift(); name; name = queue.shift()) {
			const { code, log } = await build(name);
			if (code !== 0) {
				failed = true;
				console.error(`${name} did not build:\n${log.slice(-1500)}`);
				continue;
			}
			const to = `${root}apps/docs/public/live/${name}`;
			await mkdir(to, { recursive: true });
			await cp(`${root}examples/${name}/${OUTPUT[name]}`, to, { recursive: true, force: true });
			// React Router writes the pages under the base path and leaves the assets out of it.
			if (name === "react-router")
				await cp(`${root}examples/${name}/build/client/assets`, `${to}/assets`, { recursive: true, force: true });
			console.log(name);
		}
	}),
);
process.exit(failed ? 1 : 0);
