import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { check, diff, explain, type Options } from "./commands";
import { FRAMEWORKS, init } from "./init";
import { progress } from "./progress";
import { isUrl } from "./read";
import { viewFor } from "./view";

const HELP = `anyseo: one definition per page, checked against what the site publishes

  anyseo check [folder|url]     Audit the build, or a running site. Exits 1 if there are errors
  anyseo diff <live> [new]      What the new version would lose in search. Two folders or URLs
  anyseo explain <page>         What one page publishes, and why
  anyseo init                   Set up this project. Never overwrites a file
  anyseo emit --app <file>      Write sitemap.xml and robots.txt into a static build
  anyseo mcp                    check, diff and explain, for agents, over stdio

Options
  --json                Print JSON
  --strict              check, diff: warnings fail too
  --all                 check, diff: every page of each problem, and not the first ones
  --allow <path>        diff: a page that changes on purpose. Repeat it, or end it with *
  --target <where>      explain: the folder or URL to read
  --max <n>             check, diff: pages to crawl at most (500)
  --framework <name>    init: skip the detection
  --agents              init: also write a section in AGENTS.md
  --dry-run             init: show what it would write
  --out <folder>        emit: the build folder (found by itself if there is one)
  --html                emit: also one HTML per page, for apps rendered in the browser
  --root <folder>       The project (current folder)`;

const BINDINGS = Object.keys(FRAMEWORKS);
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
	version: string;
};
/** `--max` as a number of pages. */
const limit = (value?: string) => {
	if (value === undefined) return undefined;
	if (!/^[1-9]\d*$/.test(value)) throw new Error(`--max is a number of pages, not "${value}".`);
	return Number(value);
};
const print = (text: string) => process.stdout.write(`${text}\n`);

/** Shows how the crawl goes, and leaves no trace of it before the report or an error. */
const reading = async <T>(work: (onProgress?: Options["onProgress"]) => Promise<T>) => {
	const line = progress();
	try {
		return await work(line.update);
	} finally {
		line.stop();
	}
};

async function main(): Promise<number> {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			json: { type: "boolean" },
			strict: { type: "boolean" },
			all: { type: "boolean" },
			allow: { type: "string", multiple: true },
			target: { type: "string" },
			max: { type: "string" },
			framework: { type: "string" },
			agents: { type: "boolean" },
			"dry-run": { type: "boolean" },
			app: { type: "string" },
			out: { type: "string" },
			html: { type: "boolean" },
			root: { type: "string" },
			help: { type: "boolean", short: "h" },
			version: { type: "boolean", short: "v" },
		},
	});
	const view = viewFor(process.stdout);
	const started = performance.now();
	const context = () => ({
		took: performance.now() - started,
		all: values.all,
		strict: values.strict,
		max: limit(values.max),
		dryRun: values["dry-run"],
	});
	const [command, argument, second] = positionals;
	const root = resolve(values.root ?? ".");
	const json = (value: unknown) => print(JSON.stringify(value, null, 2));
	if (values.version) return (print(version), 0);
	if (values.help || !command) return (print(view.help(HELP)), 0);

	if (command === "check") {
		const report = await reading((onProgress) =>
			check({ root, target: argument ?? values.target, max: limit(values.max), onProgress }),
		);
		const failed = !report.ok || (values.strict && report.warnings > 0);
		if (values.json) json(report);
		else print(view.check(report, { ...context(), target: argument ?? values.target }));
		return failed ? 1 : 0;
	}
	if (command === "diff") {
		if (!argument) throw new Error("Compare with what? For example: anyseo diff https://acme.com");
		const result = await reading((onProgress) =>
			diff({
				root,
				before: argument,
				after: second ?? values.target,
				allow: values.allow,
				max: limit(values.max),
				onProgress,
			}),
		);
		if (values.json) json(result);
		else print(view.diff(result, { ...context(), target: `${argument} → ${second ?? values.target ?? "the build"}` }));
		return !result.ok || (values.strict && result.warnings > 0) ? 1 : 0;
	}
	if (command === "explain") {
		if (!argument) throw new Error("Which page? For example: anyseo explain /about");
		const page = await reading((onProgress) => explain(argument, { root, target: values.target, onProgress }));
		if (values.json) json(page);
		else print(view.explain(page, { ...context(), target: values.target ?? (isUrl(argument) ? argument : undefined) }));
		return page.found ? 0 : 1;
	}
	if (command === "init") {
		const result = await init({ root, framework: values.framework, agents: values.agents, dryRun: values["dry-run"] });
		if (values.json) return (json(result), 0);
		print(view.init(result, context()));
		return 0;
	}
	if (command === "emit") {
		if (!values.app) throw new Error("Which file exports app? For example: anyseo emit --app src/seo.server.ts");
		const [{ createJiti }, { emit }, { findOutput }] = await Promise.all([
			import("jiti"),
			import("@anyseo/core/node"),
			import("./read"),
		]);
		const { app } = await createJiti(`${root}/`, {
			tsconfigPaths: true,
			// Outside the app there is no head to write to, and Angular or Nuxt would not even load.
			alias: Object.fromEntries(
				BINDINGS.map((name) => [`@anyseo/${name}`, fileURLToPath(import.meta.resolve("@anyseo/core"))]),
			),
		}).import<{ app?: Parameters<typeof emit>[0] }>(resolve(root, values.app));
		if (!app) throw new Error(`${values.app} does not export "app".`);
		const files = await emit(app, values.out ? resolve(root, values.out) : findOutput(root), { html: values.html });
		if (values.json) json({ files });
		else print(view.emit(files));
		return 0;
	}
	if (command === "mcp") {
		await (await import("./mcp")).serve(root, version);
		return 0;
	}
	throw new Error(`Unknown command "${command}". Run anyseo --help`);
}

main().then(
	(code) => {
		process.exitCode = code;
	},
	(error: Error) => {
		// Whoever asked for JSON reads it from one place, whatever happened.
		if (process.argv.includes("--json")) print(JSON.stringify({ error: error.message }, null, 2));
		else process.stderr.write(`${viewFor(process.stderr).error(error.message)}\n`);
		process.exitCode = 2;
	},
);
