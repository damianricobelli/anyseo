import { styleText } from "node:util";
import type { Issue } from "../audit";
import { enough, type View } from "./view";

const mark = (severity: string) => (severity === "error" ? styleText("red", "error") : styleText("yellow", "warn "));

const issueLines = (issues: readonly Issue<string>[]) =>
	issues.flatMap((issue) => [
		`${mark(issue.severity)} ${issue.code} ${styleText("bold", issue.path)}  ${issue.message}`,
		...(issue.evidence ? [styleText("dim", `      ${JSON.stringify(issue.evidence)}`)] : []),
		styleText("dim", `      ${issue.fix}${issue.file ? `  ${issue.file}` : ""}`),
	]);

/** One line per finding, to search and to cut. Scripts read it: it changes as little as possible. */
export const plain: View = {
	help: (text) => text,
	check: (report, { max }) =>
		[
			...issueLines(report.issues),
			...(report.issues.length ? [""] : []),
			`${report.pages} pages, ${report.errors} errors, ${report.warnings} warnings`,
			...(report.skipped
				? [`${report.skipped} more pages of the sitemap were not read. Read them all with --max ${enough(report, max)}`]
				: []),
		].join("\n"),
	diff: (result, { all }) => {
		const changes = all ? result.changes : result.changes.slice(0, 20);
		const more = result.changes.length - changes.length;
		return [
			...issueLines(result.issues),
			...(result.issues.length ? [""] : []),
			...changes.flatMap(({ path, field, before, after }) => [
				`${styleText("cyan", "changed")} ${styleText("bold", path)} ${field}`,
				styleText("dim", `      ${JSON.stringify(before)}\n      ${JSON.stringify(after)}`),
			]),
			...(more ? [`…and ${more} more. See them with --all`] : []),
			...(result.changes.length ? [""] : []),
			`${result.compared} pages compared, ${result.errors} errors, ${result.warnings} warnings, ${result.changes.length} texts changed, ${result.added.length} new pages`,
		].join("\n");
	},
	explain: (page) => {
		if (!page.found) return `${page.path} is not in the site.${page.inSitemap ? " The sitemap lists it." : ""}`;
		const row = (name: string, value: unknown) =>
			`${styleText("dim", name.padEnd(13))}${value ?? styleText("yellow", "none")}`;
		return [
			styleText("bold", page.path),
			row("defined in", page.file ? `${page.file}  ${page.route}` : undefined),
			row(
				"indexable",
				page.indexable
					? "yes"
					: `no${page.noindexFrom ? `, from ${page.noindexFrom}` : page.redirect ? `, redirects to ${page.redirect}` : ""}`,
			),
			row("in sitemap", page.inSitemap ? "yes" : "no"),
			row("title", page.head?.title),
			row("description", page.head?.description),
			row("canonical", page.head?.canonical),
			...page.issues.map((issue) => `${mark(issue.severity)} ${issue.code} ${issue.message}`),
		].join("\n");
	},
	init: (result, { dryRun }) =>
		[
			...result.written.map((file) => `${styleText("green", dryRun ? "would write" : "wrote")} ${file}`),
			...result.kept.map((file) => `${styleText("dim", "kept")} ${file}`),
			"\nNext",
			...[result.install, ...result.next, "Your typecheck now names each route without SEO."].flatMap((step) =>
				step ? [`  ${step}`] : [],
			),
		].join("\n"),
	emit: (files) => `${files.length} files: ${files.slice(0, 5).join(", ")}${files.length > 5 ? "…" : ""}`,
	error: (message) => `anyseo: ${message}`,
};
