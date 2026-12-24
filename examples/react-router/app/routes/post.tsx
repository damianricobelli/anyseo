import { getPost } from "@examples/data";
import { blogPost } from "../seo";
import type { Route } from "./+types/post";

export const loader = ({ params }: Route.LoaderArgs) => ({ post: getPost(params.slug) });
export const clientLoader = ({ params }: Route.ClientLoaderArgs) => ({ post: getPost(params.slug) });
export const meta: Route.MetaFunction = blogPost.meta;

export default function Page({ loaderData: { post } }: Route.ComponentProps) {
	return (
		<article>
			<h1>{post.title}</h1>
			<p>{post.excerpt}</p>
		</article>
	);
}
