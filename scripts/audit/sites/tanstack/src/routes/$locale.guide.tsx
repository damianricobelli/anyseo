import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/guide")({
	head: ({ params }) =>
		params.locale === "en"
			? {
					meta: [{ title: "Guide" }, { name: "description", content: "Look after your chair." }],
					links: [{ rel: "alternate", hrefLang: "es", href: "https://acme.com/es/guide" }],
				}
			: { meta: [{ title: "Guía" }, { name: "description", content: "Cuida tu silla." }] },
	component: () => <h1>Guide</h1>,
});
