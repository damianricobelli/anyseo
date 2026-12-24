import { createFileRoute } from "@tanstack/react-router";
import { about } from "../seo";

export const Route = createFileRoute("/about")({
	head: about.head,
	component: () => <h1>About</h1>,
});
