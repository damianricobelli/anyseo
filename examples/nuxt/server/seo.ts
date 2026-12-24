import { getPost, posts } from "@examples/data";
import { about, blogPost, chair, guide, home, site } from "../shared/seo";

export const app = site.app([
	home,
	about,
	chair,
	guide,
	blogPost.list(() => posts.map(({ slug }) => ({ params: { slug }, data: { post: getPost(slug) } }))),
]);
