import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/blog/$slug")({
	head: ({ params }) => ({
		meta: [
			{ title: params.slug },
			{ name: "description", content: `About ${params.slug}` },
			...(params.slug === "secret" ? [{ name: "robots", content: "noindex" }] : []),
		],
	}),
	component: () => <h1>Post</h1>,
});
