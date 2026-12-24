export const NAV = [
	{ title: "Start", items: ["start", "pages", "sitemap"] },
	{ title: "Going further", items: ["languages", "structured-data", "defaults", "testing"] },
	{
		title: "Frameworks",
		items: ["next", "nuxt", "tanstack", "react-router", "svelte", "astro", "angular", "vue"].map(
			(name) => `frameworks/${name}`,
		),
	},
	{ title: "Tools", items: ["cli", "agents"] },
	{ title: "Reference", items: ["api", "errors"] },
];
/** The menu with each page's title and address. */
export const menu = (entries: readonly { id: string; data: { title: string } }[]) =>
	NAV.map((group) => ({
		title: group.title,
		items: group.items.map((id) => ({
			href: `/docs/${id}/`,
			title: entries.find((entry) => entry.id === id)?.data.title ?? id,
		})),
	}));
export const ORDER = NAV.flatMap((group) => group.items);
