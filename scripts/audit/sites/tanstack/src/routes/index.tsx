import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
	head: () => ({ meta: [{ title: "Home" }, { name: "description", content: "Chairs that last." }] }),
	component: () => <h1>Home</h1>,
});
