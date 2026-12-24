import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/chair")({
	head: () => ({
		meta: [{ title: "The chair" }, { name: "description", content: "One chair, made well." }],
		scripts: [
			{
				type: "application/ld+json",
				children: JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: "The chair" }),
			},
		],
	}),
	component: () => <h1>The chair</h1>,
});
