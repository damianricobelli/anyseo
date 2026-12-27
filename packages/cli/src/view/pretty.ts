import { stripVTControlCharacters } from "node:util";
import boxen from "boxen";
import chalk from "chalk";
import Table from "cli-table3";
import stringWidth from "string-width";
import type { Issue } from "../audit";
import { isUrl } from "../read";
import { type Context, enough, type View } from "./view";

type AnyIssue = Pick<Issue<string>, "code" | "rule" | "severity" | "message" | "fix" | "file" | "evidence"> & {
	path?: string;
};
/** Pages of one problem that fit without hiding the next one. */
const SHOWN = 5;
const PAD = "  ";
/** Problems of an address that is not a page, so it does not count as one. */
const NOT_A_PAGE = new Set([
	"broken-in-sitemap",
	"broken-link",
	"redirect-in-sitemap",
	"blocked-in-sitemap",
	"not-in-build",
]);

const count = (value: number, one?: string, many = `${one}s`) =>
	`${value.toLocaleString("en-US")}${one ? ` ${value === 1 ? one : many}` : ""}`;
/** Text of the site, which could carry codes that move the cursor or repaint the terminal. */
const safe = (value: unknown) =>
	stripVTControlCharacters(String(value))
		.replace(/\p{Cc}+/gu, " ")
		.trim();
const cut = (text: string, width: number) => {
	if (stringWidth(text) <= width) return text;
	let short = "";
	for (const { segment } of new Intl.Segmenter().segment(text)) {
		if (stringWidth(short + segment) > width - 1) break;
		short += segment;
	}
	return `${short.trimEnd()}…`;
};
const pad = (text: string, width: number) => text + " ".repeat(Math.max(0, width - stringWidth(text)));
const wrap = (text: string, width: number) => {
	const lines = [""];
	for (const word of text.split(/\s+/)) {
		const last = lines.at(-1) as string;
		if (last && stringWidth(`${last} ${word}`) > width) lines.push(word);
		else lines[lines.length - 1] = last ? `${last} ${word}` : word;
	}
	return lines;
};
const duration = (ms: number) => {
	if (ms < 1000) return `${Math.round(ms)}ms`;
	const seconds = ms / 1000;
	if (seconds < 60) return `${seconds.toFixed(1)}s`;
	return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
};
const words = (rule: string) =>
	rule === "missing-social" ? "Missing social tags" : `${rule[0]?.toUpperCase()}${rule.slice(1).replaceAll("-", " ")}`;
const tone = (severity: string) => (severity === "error" ? chalk.red : chalk.yellow);
const icon = (severity: string) => (severity === "error" ? "✖" : "▲");
const badge = (severity: string, code: string) =>
	(severity === "error" ? chalk.bgRed : chalk.bgYellow).black.bold(` ${code} `);

/** `/docs/api/users` is part of `/docs/api`. */
const section = (path: string) => {
	const parts = path.split("/").slice(1);
	return `/${parts.slice(0, Math.min(2, Math.max(1, parts.length - 1))).join("/")}`;
};
const mostly = (issues: readonly AnyIssue[]) => {
	const sections = new Map<string, number>();
	for (const { path = "/" } of issues) sections.set(section(path), (sections.get(section(path)) ?? 0) + 1);
	return [...sections].sort((a, b) => b[1] - a[1]);
};

/** How to ask for that page in the place it was read from. */
const explained = (path: string, target?: string) => {
	if (!target) return path;
	return isUrl(target) ? new URL(path, target).href : `${path} --target ${target}`;
};

/** What was found in a page, in words. */
function detail({ rule, evidence }: AnyIssue): string {
	if (!evidence) return "";
	if (rule === "invalid-structured-data" && Array.isArray(evidence.missing))
		return evidence.missing.map(({ type, missing }) => `${safe(type)} needs ${safe(missing)}`).join("; ");
	if (rule === "duplicate-title" && Array.isArray(evidence.others)) {
		const [first, ...rest] = evidence.others;
		return `“${safe(evidence.title)}”, also in ${safe(first)}${rest.length ? ` and ${rest.length} more` : ""}`;
	}
	if (rule === "broken-link") return `${evidence.status || "no answer"}, linked from ${safe(evidence.from)}`;
	const text = (value: unknown): string =>
		Array.isArray(value) ? value.map(text).join(", ") : safe(typeof value === "object" ? JSON.stringify(value) : value);
	return Object.entries(evidence)
		.map(([name, value]) => `${name}: ${text(value)}`)
		.join(", ");
}

function group(issues: readonly AnyIssue[]) {
	const groups = new Map<string, AnyIssue[]>();
	for (const issue of issues) groups.set(issue.code, [...(groups.get(issue.code) ?? []), issue]);
	const rank = (issues: readonly AnyIssue[]) => (issues[0]?.severity === "error" ? 0 : 1);
	return ([...groups.values()] as [AnyIssue, ...AnyIssue[]][]).sort((a, b) => rank(a) - rank(b) || b.length - a.length);
}

/** The terminal as wide as it is, up to where a line is still easy to read. */
export function pretty(columns = 80): View {
	const width = Math.max(40, Math.min(columns, 100) - 2);
	const inner = width - PAD.length * 2;
	const indent = (lines: readonly string[], by = PAD) => lines.map((line) => (line ? by + line : line));

	const header = (command: string, target?: string) => [
		"",
		`${PAD}${chalk.bgCyan.black.bold(" anyseo ")} ${chalk.bold(command)}${target ? `  ${chalk.cyan(safe(target))}` : ""}`,
		"",
	];
	const box = (title: string, color: "green" | "yellow" | "red" | "cyan", lines: readonly string[]) =>
		indent(
			boxen(lines.join("\n"), {
				title: chalk.bold(title),
				borderStyle: "round",
				borderColor: color,
				padding: { left: 2, right: 2, top: 1, bottom: 1 },
				width: width - PAD.length,
			}).split("\n"),
		);
	const fixLines = (fix: string) =>
		wrap(fix, inner - 7).map((line, index) => `${index ? "     " : chalk.green("Fix  ")}${line}`);

	/** One problem: what it is, where, and how to solve it. */
	const problem = (issues: readonly [AnyIssue, ...AnyIssue[]], all = false) => {
		const [first] = issues;
		const paint = tone(first.severity);
		const shown = all || issues.length <= SHOWN + 1 ? issues : issues.slice(0, SHOWN);
		const files = new Set(issues.map((issue) => issue.file));
		const column = Math.min(Math.max(...shown.map(({ path = "" }) => stringWidth(safe(path)))), Math.floor(inner / 2));
		const rows = shown.flatMap((issue) => {
			const path = safe(issue.path ?? "");
			const more = [detail(issue), files.size > 1 && issue.file].filter(Boolean).join("  ");
			if (!more) return [path];
			const room = inner - column - 4;
			// A path is there to be copied: it is never cut.
			return stringWidth(path) <= column
				? [`${pad(path, column)}  ${chalk.dim(all ? more : cut(more, room))}`]
				: [path, `${PAD}${chalk.dim(all ? more : cut(more, inner - 4))}`];
		});
		const bar = paint("│");
		const [file] = files;
		return [
			`${PAD}${badge(first.severity, first.code)} ${chalk.bold(words(first.rule))}  ${chalk.dim(count(issues.length, "page"))}`,
			...[
				...wrap(first.message, inner - 2).map((line) => chalk.dim(line)),
				"",
				...rows,
				...(shown.length < issues.length ? [chalk.dim(`… and ${count(issues.length - shown.length)} more`)] : []),
				"",
				...fixLines(first.fix),
				...(files.size === 1 && file ? [`${chalk.green("In   ")}${chalk.cyan(file)}`] : []),
			].map((line) => `${PAD}${bar}${line ? ` ${line}` : ""}`),
			"",
		];
	};

	/** Every problem in one look. */
	const overview = (groups: readonly (readonly [AnyIssue, ...AnyIssue[]])[]) => {
		const wide = width >= 76;
		const line = (text: string) => chalk.dim(text);
		const table = new Table({
			head: ["", "Rule", "Problem", "Pages", ...(wide ? ["Mostly in"] : [])].map((text) => chalk.bold(text)),
			colAligns: ["left", "left", "left", "right", "left"],
			style: { head: [], border: [], "padding-left": 1, "padding-right": 1 },
			chars: {
				top: line("─"),
				"top-mid": line("┬"),
				"top-left": line("╭"),
				"top-right": line("╮"),
				bottom: line("─"),
				"bottom-mid": line("┴"),
				"bottom-left": line("╰"),
				"bottom-right": line("╯"),
				left: line("│"),
				"left-mid": "",
				mid: "",
				"mid-mid": "",
				right: line("│"),
				"right-mid": "",
				middle: line("│"),
			},
		});
		for (const issues of groups) {
			const [first] = issues;
			const [[place, times] = ["", 0]] = mostly(issues);
			const paint = tone(first.severity);
			table.push([
				paint(icon(first.severity)),
				paint(first.code),
				cut(words(first.rule), wide ? 40 : width - 32),
				chalk.bold(count(issues.length)),
				...(wide ? [cut(safe(place), 26) + (times < issues.length ? chalk.dim(` (${count(times)})`) : "")] : []),
			]);
		}
		return [...indent(table.toString().split("\n")), ""];
	};
	const totals = (errors: number, warnings: number) =>
		[
			errors ? chalk.red.bold(`✖ ${count(errors, "error")}`) : chalk.green("✔ 0 errors"),
			warnings ? chalk.yellow.bold(`▲ ${count(warnings, "warning")}`) : chalk.green("✔ 0 warnings"),
		].join("   ");
	const verdict = (ok: boolean, warnings: number, strict?: boolean) =>
		!ok || (strict && warnings)
			? (["Failed", "red"] as const)
			: warnings
				? (["Passed, with warnings", "yellow"] as const)
				: (["Passed", "green"] as const);
	/** What to run next: why, and the command to copy. */
	const hints = (lines: readonly (readonly [string, string])[]) => {
		const column = Math.max(0, ...lines.map(([why]) => why.length));
		return lines.map(([why, command]) => `${PAD}${chalk.dim(why.padEnd(column))}  ${chalk.cyan(command)}`);
	};
	const hidden = (groups: readonly (readonly AnyIssue[])[], { all }: Context) =>
		!all && groups.some((issues) => issues.length > SHOWN + 1);

	return {
		help: (text) =>
			text
				.split("\n")
				.map((line, index) => {
					if (!index) return `\n${PAD}${chalk.bgCyan.black.bold(" anyseo ")} ${line.replace(/^anyseo: /, "")}`;
					if (/^\S/.test(line)) return `${PAD}${chalk.bold(line)}`;
					const [, left = "", gap = "", right = ""] = /^(\s+\S.*?)(\s{2,})(\S.*)$/.exec(line) ?? [];
					return left ? `${PAD}${chalk.cyan(left)}${gap}${chalk.dim(right)}` : line;
				})
				.join("\n")
				.concat("\n"),
		check: (report, context) => {
			const groups = group(report.issues);
			const [title, color] = verdict(report.ok, report.warnings, context.strict);
			const touched = new Set(report.issues.filter(({ rule }) => !NOT_A_PAGE.has(rule)).map((issue) => issue.path))
				.size;
			const clean = report.pages ? Math.max(0, report.pages - touched) / report.pages : 0;
			// 99.9% is not all of them.
			const percent = Math.floor(clean * 100);
			const size = Math.max(10, Math.min(32, inner - 40));
			const full = Math.floor(clean * size);
			const paint = percent >= 90 ? chalk.green : percent >= 50 ? chalk.yellow : chalk.red;
			const { target } = context;
			const page = report.issues.find(({ rule }) => !NOT_A_PAGE.has(rule))?.path;
			return [
				...header("check", target ?? "the build"),
				...groups.flatMap((issues) => problem(issues, context.all)),
				...(groups.length > 1 ? overview(groups) : []),
				...box(title, color, [
					`${chalk.bold(count(report.pages, "page"))} read${context.took === undefined ? "" : ` in ${duration(context.took)}`}`,
					`${paint("█".repeat(full))}${chalk.dim("░".repeat(size - full))}  ${chalk.bold(`${percent}%`)} without problems`,
					"",
					totals(report.errors, report.warnings),
				]),
				"",
				...hints([
					...(hidden(groups, context) ? [["Every page of each problem", "--all"] as const] : []),
					...(report.skipped
						? [[`${count(report.skipped, "page")} not read`, `--max ${enough(report, context.max)}`] as const]
						: []),
					...(page ? [["One page in detail", `anyseo explain ${explained(safe(page), target)}`] as const] : []),
				]),
			].join("\n");
		},
		diff: (result, context) => {
			const groups = group(result.issues);
			const [title, color] = verdict(result.ok, result.warnings, context.strict);
			const changes = context.all ? result.changes : result.changes.slice(0, 10);
			const text = (value: string | null) =>
				value === null ? "(none)" : cut(safe(value), context.all ? 1e4 : inner - 4);
			return [
				...header("diff", context.target),
				...groups.flatMap((issues) => problem(issues, context.all)),
				...(groups.length > 1 ? overview(groups) : []),
				...(changes.length
					? [`${PAD}${chalk.bold("Texts that change")}  ${chalk.dim(count(result.changes.length))}`, ""]
					: []),
				...changes.flatMap(({ path, field, before, after }) => [
					`${PAD}${safe(path)} ${chalk.dim(field)}`,
					`${PAD}${chalk.red(`- ${text(before)}`)}`,
					`${PAD}${chalk.green(`+ ${text(after)}`)}`,
					"",
				]),
				...(changes.length < result.changes.length
					? [`${PAD}${chalk.dim(`… and ${count(result.changes.length - changes.length)} more`)}`, ""]
					: []),
				...box(title, color, [
					`${chalk.bold(count(result.compared, "page"))} compared${context.took === undefined ? "" : ` in ${duration(context.took)}`}`,
					`${count(result.added.length, "new page")}, ${count(result.changes.length, "text")} changed`,
					"",
					totals(result.errors, result.warnings),
				]),
				"",
				...hints([
					...(hidden(groups, context) || changes.length < result.changes.length
						? [["Every page and every text", "--all"] as const]
						: []),
					...(result.issues.length ? [["Accept a change made on purpose", "--allow <path>"] as const] : []),
				]),
			].join("\n");
		},
		explain: (page, context) => {
			if (!page.found)
				return [
					...header("explain", context.target),
					`${PAD}${chalk.red("✖")} ${chalk.bold(safe(page.path))} is not in the site.${page.inSitemap ? " The sitemap lists it." : ""}`,
					"",
				].join("\n");
			const { head } = page;
			const yes = (value: boolean, no = "no") => (value ? `${chalk.green("✔")} yes` : `${chalk.yellow("▲")} ${no}`);
			const row = (name: string, value?: string | null, none = chalk.yellow("none")) => {
				const lines = value ? wrap(value, inner - 16) : [none];
				return lines.map((line, index) => `${PAD}${chalk.dim(pad(index ? "" : name, 16))}${line}`);
			};
			const languages = Object.keys(head?.languages ?? {});
			const social = Object.keys(head?.social ?? {});
			const why = page.noindexFrom
				? `no, from ${page.noindexFrom}`
				: page.redirect
					? `no, redirects to ${safe(page.redirect)}`
					: page.status !== 200
						? `no, answers ${page.status}`
						: "no";
			return [
				...header("explain", context.target),
				...(head?.title
					? [
							...box("As a search result", "cyan", [
								chalk.dim(cut(safe(head.canonical ?? page.path), inner - 8)),
								chalk.blue.bold(cut(safe(head.title), inner - 8)),
								...(head.description
									? wrap(cut(safe(head.description), 160), inner - 8)
									: [chalk.yellow("No description: the search engine picks a text of the page.")]),
							]),
							"",
						]
					: []),
				...row("Page", safe(page.path)),
				// A site that does not use anyseo has no file to show.
				...(page.file ? row("Defined in", `${page.file}  ${page.route ?? ""}`) : []),
				...row("Indexable", yes(page.indexable, why)),
				...row("In sitemap", yes(page.inSitemap)),
				...row("Title", head?.title && `${safe(head.title)} ${chalk.dim(`(${safe(head.title).length})`)}`),
				...row(
					"Description",
					head?.description && `${safe(head.description)} ${chalk.dim(`(${safe(head.description).length})`)}`,
				),
				...row("Canonical", head?.canonical && safe(head.canonical)),
				...row("Languages", languages.map(safe).join(", "), chalk.dim("none")),
				...row("Social tags", social.map(safe).join(", ")),
				...row(
					"Structured data",
					head?.structuredData ? count(head.structuredData, "block") : undefined,
					chalk.dim("none"),
				),
				"",
				...(page.issues.length
					? page.issues.flatMap((issue) => [
							`${PAD}${badge(issue.severity, issue.code)} ${chalk.bold(words(issue.rule))}`,
							...[
								...wrap(issue.message, inner - 2).map((line) => chalk.dim(line)),
								...(issue.evidence ? wrap(detail(issue), inner - 2) : []),
								...fixLines(issue.fix),
							].map((line) => `${PAD}${tone(issue.severity)("│")} ${line}`),
							"",
						])
					: [`${PAD}${chalk.green("✔")} No problems in this page.`, ""]),
			].join("\n");
		},
		init: (result, { dryRun }) =>
			[
				...header("init", result.framework),
				...result.written.map((file) => `${PAD}${chalk.green(dryRun ? "+" : "✔")} ${file}`),
				...result.kept.map((file) => `${PAD}${chalk.dim(`· ${file}  it was there, not touched`)}`),
				"",
				...box(dryRun ? "Nothing was written. Next" : "Next", "cyan", [
					...[result.install, ...result.next]
						.flatMap((step) => step ?? [])
						.flatMap((step, index) =>
							wrap(step, inner - 11).map((line, part) => `${part ? "   " : chalk.cyan.bold(`${index + 1}. `)}${line}`),
						),
					"",
					chalk.dim("Your typecheck now names each route without SEO."),
				]),
				"",
			].join("\n"),
		emit: (files) =>
			[
				...header("emit"),
				...files.slice(0, 10).map((file) => `${PAD}${chalk.green("✔")} ${file}`),
				...(files.length > 10 ? [`${PAD}${chalk.dim(`… and ${count(files.length - 10)} more`)}`] : []),
				"",
				`${PAD}${chalk.bold(count(files.length, "file"))} written`,
				"",
			].join("\n"),
		error: (message) =>
			[
				"",
				...wrap(message, inner).map((line, index) => `${PAD}${index ? "  " : `${chalk.red("✖")} `}${line}`),
				"",
			].join("\n"),
	};
}
