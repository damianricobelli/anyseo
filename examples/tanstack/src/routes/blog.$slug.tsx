import { getPost } from "@examples/data";
import { createFileRoute } from "@tanstack/react-router";
import { blogPost } from "../seo";

export const Route = createFileRoute("/blog/$slug")({
	loader: ({ params }) => ({ post: getPost(params.slug), related: ["not used by the head"] }),
	head: blogPost.head,
	component: Page,
});

function Page() {
	const { post } = Route.useLoaderData();
	return (
		<article>
			<h1>{post.title}</h1>
			<p>{post.excerpt}</p>
		</article>
	);
}
