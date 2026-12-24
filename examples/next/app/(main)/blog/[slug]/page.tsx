import { getPost, posts } from "@examples/data";
import { cache } from "react";
import { blogPost } from "../../../../seo";

// One query for the metadata and the page.
const load = cache(async (slug: string) => ({ post: getPost(slug) }));

export const generateStaticParams = () => posts.map(({ slug }) => ({ slug }));
export const generateMetadata = blogPost.metadata(({ slug }) => load(slug));

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
	const { post } = await load((await params).slug);
	return (
		<article>
			<h1>{post.title}</h1>
			<p>{post.excerpt}</p>
		</article>
	);
}
