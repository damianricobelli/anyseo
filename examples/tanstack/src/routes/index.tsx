import { createFileRoute } from "@tanstack/react-router";
import { home } from "../seo";

export const Route = createFileRoute("/")({
	head: home.head,
	component: () => <h1>Home</h1>,
});
