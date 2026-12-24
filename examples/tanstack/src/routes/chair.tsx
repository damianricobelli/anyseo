import { createFileRoute } from "@tanstack/react-router";
import { chair } from "../seo";

export const Route = createFileRoute("/chair")({
	head: chair.head,
	component: () => <h1>The chair</h1>,
});
