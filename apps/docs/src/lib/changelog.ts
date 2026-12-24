import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { FRAMEWORKS, type FrameworkId } from "./frameworks";

type Bump = "major" | "minor" | "patch";
const TITLES: Record<Bump, string> = { major: "Breaking changes", minor: "What is new", patch: "Fixes" };
const NEXT = "Next release";

/** What a framework installs besides its own package. */
const ALSO: Partial<Record<FrameworkId, string[]>> = { nuxt: ["@anyseo/vue"], vue: ["@anyseo/vite"] };

interface Change {
	release: string;
	bump: Bump;
	text: string;
	packages: string[];
}
const read = (file: string) => readFile(file, "utf8").catch(() => "");

/** Every change, from the CHANGELOG.md of each package and the changesets that are waiting for a release. */
async function changes(root: string): Promise<Change[]> {
	const found = new Map<string, Change>();
	const add = (release: string, bump: Bump, text: string, name: string) => {
		const key = `${release}\n${bump}\n${text}`;
		const change = found.get(key) ?? { release, bump, text, packages: [] };
		if (!change.packages.includes(name)) change.packages.push(name);
		found.set(key, change);
	};
	for (const file of (await readdir(join(root, ".changeset"))).sort()) {
		if (!file.endsWith(".md") || file === "README.md") continue;
		const [, front = "", text = ""] = (await read(join(root, ".changeset", file))).split(/^---\n/m);
		for (const [, name = "", bump] of front.matchAll(/^"(.+)": (major|minor|patch)$/gm))
			add(NEXT, bump as Bump, text.trim(), name);
	}
	for (const folder of (await readdir(join(root, "packages"))).sort()) {
		const log = await read(join(root, "packages", folder, "CHANGELOG.md"));
		const name = log.match(/^# (.+)$/m)?.[1] ?? "";
		for (const part of log.split(/^## /m).slice(1)) {
			const release = part.slice(0, part.indexOf("\n")).trim();
			for (const group of part.split(/^### /m).slice(1)) {
				const bump = group.match(/^\w+/)?.[0].toLowerCase() as Bump;
				for (const item of group.split(/^- /m).slice(1)) {
					if (item.startsWith("Updated dependencies")) continue;
					// The commit that changesets writes first says nothing to a reader.
					add(
						release,
						bump,
						item
							.replace(/^[0-9a-f]{7,}: /, "")
							.replace(/^ {2}/gm, "")
							.trim(),
						name,
					);
				}
			}
		}
	}
	return [...found.values()];
}
const order = (release: string) => release.split(".").map(Number);
const newest = (a: string, b: string) => {
	if (a === NEXT || b === NEXT) return a === NEXT ? -1 : 1;
	const [x, y] = [order(a), order(b)];
	return (y[0] ?? 0) - (x[0] ?? 0) || (y[1] ?? 0) - (x[1] ?? 0) || (y[2] ?? 0) - (x[2] ?? 0);
};

/** The changelog of one version, with only what a framework installs, or with everything. */
export async function changelog(root: string, version: string, id?: FrameworkId) {
	const name = FRAMEWORKS.find((item) => item.id === id)?.name;
	const installed = id && ["@anyseo/cli", "@anyseo/core", `@anyseo/${id}`, ...(ALSO[id] ?? [])];
	const all = (await changes(root)).filter(
		(change) =>
			(change.release === NEXT || `v${order(change.release)[0]}` === version) &&
			(!installed || change.packages.some((item) => installed.includes(item))),
	);
	const releases = [...new Set(all.map((change) => change.release))].sort(newest);
	const body = releases.map((release) => {
		const groups = (Object.keys(TITLES) as Bump[]).map((bump) => {
			const items = all.filter((change) => change.release === release && change.bump === bump);
			const lines = items.map(({ text, packages }) => {
				const shown = packages.filter((item) => !installed || installed.includes(item));
				return `- ${text.replace(/\n/g, "\n  ")}\n\n  ${shown.map((item) => `\`${item}\``).join(" ")}`;
			});
			return items.length ? `### ${TITLES[bump]}\n\n${lines.join("\n\n")}` : "";
		});
		return `## ${release === NEXT ? NEXT : `v${release}`}\n\n${groups.filter(Boolean).join("\n\n")}`;
	});
	return `---
title: "Changelog"
search: "Changelog${name ? ` of anyseo for ${name}` : " of every anyseo package"}"
description: "${name ? `What changed in each release for a ${name} project: its package, the core and the command.` : "What changed in each release of anyseo: the core, the command and the package of every framework."}"
---

Every package shares one version, so \`@anyseo/${id ?? "next"}\` goes with the \`@anyseo/cli\` of the same number.

${body.join("\n\n") || "Nothing has been released yet."}
`;
}
