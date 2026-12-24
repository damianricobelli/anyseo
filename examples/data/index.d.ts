export interface Post {
	slug: string;
	title: string;
	excerpt: string;
	draft: boolean;
}
/** Stands for your database. */
export const posts: readonly Post[];
export function getPost(slug: string): Post;
/** The docs edit the post of a live example through this. Not part of anyseo. */
export function onEdit(change: () => void): () => void;
