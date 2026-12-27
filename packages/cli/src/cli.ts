import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, styleText } from "node:util";
import type { Issue } from "./audit";
import { check, diff, explain, type Options } from "./commands";
import { FRAMEWORKS, init } from "./init";
import { progress } from "./progress";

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

const printIssues = (issues: readonly Issue<string>[]) => {
	for (const issue of issues) {
		const mark = issue.severity === "error" ? styleText("red", "error") : styleText("yellow", "warn ");
		print(`${mark} ${issue.code} ${styleText("bold", issue.path)}  ${issue.message}`);
		if (issue.evidence) print(styleText("dim", `      ${JSON.stringify(issue.evidence)}`));
		print(styleText("dim", `      ${issue.fix}${issue.file ? `  ${issue.file}` : ""}`));
	}
};

async function main(): Promise<number> {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			json: { type: "boolean" },
			strict: { type: "boolean" },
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
	const [command, argument, second] = positionals;
	const root = resolve(values.root ?? ".");
	const json = (value: unknown) => print(JSON.stringify(value, null, 2));
	if (values.version) return (print(version), 0);
	if (values.help || !command) return (print(HELP), 0);

	if (command === "check") {
		const report = await reading((onProgress) =>
			check({ root, target: argument ?? values.target, max: limit(values.max), onProgress }),
		);
		const failed = !report.ok || (values.strict && report.warnings > 0);
		if (values.json) json(report);
		else {
			printIssues(report.issues);
			print(
				`${report.issues.length ? "\n" : ""}${report.pages} pages, ${report.errors} errors, ${report.warnings} warnings`,
			);
			if (report.skipped)
				print(
					`${report.skipped} more pages of the sitemap were not read. Read them all with --max ${(limit(values.max) ?? 500) + report.skipped}`,
				);
		}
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
		else {
			printIssues(result.issues);
			if (result.issues.length) print("");
			for (const { path, field, before, after } of result.changes.slice(0, 20)) {
				print(`${styleText("cyan", "changed")} ${styleText("bold", path)} ${field}`);
				print(styleText("dim", `      ${JSON.stringify(before)}\n      ${JSON.stringify(after)}`));
			}
			if (result.changes.length > 20) print(`…and ${result.changes.length - 20} more. See them with --json`);
			print(
				`${result.changes.length ? "\n" : ""}${result.compared} pages compared, ${result.errors} errors, ${result.warnings} warnings, ${result.changes.length} texts changed, ${result.added.length} new pages`,
			);
		}
		return !result.ok || (values.strict && result.warnings > 0) ? 1 : 0;
	}
	if (command === "explain") {
		if (!argument) throw new Error("Which page? For example: anyseo explain /about");
		const page = await reading((onProgress) => explain(argument, { root, target: values.target, onProgress }));
		if (values.json) return (json(page), page.found ? 0 : 1);
		if (!page.found)
			return (print(`${page.path} is not in the site.${page.inSitemap ? " The sitemap lists it." : ""}`), 1);
		const row = (name: string, value: unknown) =>
			print(`${styleText("dim", name.padEnd(13))}${value ?? styleText("yellow", "none")}`);
		print(styleText("bold", page.path));
		row("defined in", page.file ? `${page.file}  ${page.route}` : undefined);
		row(
			"indexable",
			page.indexable
				? "yes"
				: `no${page.noindexFrom ? `, from ${page.noindexFrom}` : page.redirect ? `, redirects to ${page.redirect}` : ""}`,
		);
		row("in sitemap", page.inSitemap ? "yes" : "no");
		row("title", page.head?.title);
		row("description", page.head?.description);
		row("canonical", page.head?.canonical);
		for (const issue of page.issues)
			print(
				`${issue.severity === "error" ? styleText("red", "error") : styleText("yellow", "warn ")} ${issue.code} ${issue.message}`,
			);
		return 0;
	}
	if (command === "init") {
		const result = await init({ root, framework: values.framework, agents: values.agents, dryRun: values["dry-run"] });
		if (values.json) return (json(result), 0);
		for (const file of result.written)
			print(`${styleText("green", values["dry-run"] ? "would write" : "wrote")} ${file}`);
		for (const file of result.kept) print(`${styleText("dim", "kept")} ${file}`);
		print("\nNext");
		for (const step of [result.install, ...result.next, "Your typecheck now names each route without SEO."])
			if (step) print(`  ${step}`);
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
		else print(`${files.length} files: ${files.slice(0, 5).join(", ")}${files.length > 5 ? "…" : ""}`);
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
		else process.stderr.write(`anyseo: ${error.message}\n`);
		process.exitCode = 2;
	},
);
