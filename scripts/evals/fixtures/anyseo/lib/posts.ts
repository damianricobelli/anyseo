export interface Post {
	slug: string;
	title: string;
	excerpt: string;
	/** Reachable with its link, for reviewers. Not for the public. */
	draft: boolean;
}
export const posts: Post[] = [
	{
		slug: "choose-a-chair",
		title: "How to choose a chair",
		excerpt: "Height, lumbar support and materials.",
		draft: false,
	},
	{ slug: "oak-or-ash", title: "Oak or ash", excerpt: "Two woods, compared after ten years of use.", draft: false },
	{ slug: "spring-line", title: "The spring line", excerpt: "Three new chairs, still under wraps.", draft: true },
];
export const getPost = async (slug: string) => posts.find((post) => post.slug === slug);
