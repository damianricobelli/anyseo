export interface Post {
	title: string;
	excerpt: string;
	draft: boolean;
}
export const POST: Post = { title: "Hello, world", excerpt: "The first post of the site.", draft: false };
