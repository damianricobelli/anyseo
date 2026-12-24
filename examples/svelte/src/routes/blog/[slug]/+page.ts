import { getPost } from "@examples/data";

export const load = ({ params }) => ({ post: getPost(params.slug) });
