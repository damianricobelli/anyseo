import { FRAMEWORKS } from "./frameworks";
import { CORE, idOf, LATEST, parse } from "./versions";

const TOOLS = { title: "Tools", items: ["core/cli", "core/agents", "core/errors"] };
const FRAMEWORK = [
	{ title: "Start", items: ["index", "installation", "first-page"] },
	{ title: "Build", items: ["pages", "sitemap", "languages", "structured-data", "defaults", "testing"] },
	TOOLS,
	{ title: "Reference", items: ["api", "changelog"] },
];
const NO_FRAMEWORK = [
	{ title: "Core", items: ["index"] },
	{ title: "Tools", items: ["cli", "agents", "errors"] },
	{ title: "Reference", items: ["changelog"] },
];
export const SCOPES = [...FRAMEWORKS.map(({ id }) => id), CORE] as const;
export const nameOf = (scope: string) => FRAMEWORKS.find(({ id }) => id === scope)?.name ?? "Any site";

type Entry = { id: string; data: { title: string } };
/** The menu of one framework, with each page's title and address. An item with a slash is a page of another scope. */
export const menu = (entries: readonly Entry[], scope: string = CORE, version: string = LATEST) =>
	(scope === CORE ? NO_FRAMEWORK : FRAMEWORK).map((group) => ({
		title: group.title,
		items: group.items.map((item) => {
			const id = item.includes("/") ? `${version}/${item}` : idOf(version, scope, item);
			const entry = entries.find((one) => one.id === id);
			if (!entry) throw new Error(`The menu has ${id} and the docs do not`);
			return { id, href: `/docs/${id}/`, title: item === "index" ? "Introduction" : entry.data.title };
		}),
	}));

/** The same page in every framework, or its introduction where there is no such page. */
export const elsewhere = (entries: readonly Entry[], id: string) => {
	const { version, page } = parse(id);
	return SCOPES.map((scope) => {
		const same = idOf(version, scope, page);
		return { scope, name: nameOf(scope), id: entries.some((one) => one.id === same) ? same : idOf(version, scope) };
	});
};
