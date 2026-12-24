import { createFileRoute } from "@tanstack/react-router";
import { guide } from "../seo";

export const Route = createFileRoute("/$locale/guide")({
	head: guide.head,
	component: () => <h1>Guide</h1>,
});
