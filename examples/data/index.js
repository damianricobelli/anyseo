export const posts = [
	{ slug: "hello", title: "Hello, world", excerpt: "The first post of the site.", draft: false },
	{
		slug: "chairs",
		title: "How to choose a chair",
		excerpt: "Height, lumbar support and materials: what matters.",
		draft: false,
	},
	{ slug: "secret", title: "Not ready yet", excerpt: "Nobody should find this one.", draft: true },
];
const edits = new Map();
export function getPost(slug) {
	const post = posts.find((item) => item.slug === slug);
	if (!post) throw new Error(`No post ${slug}`);
	return { ...post, ...edits.get(slug) };
}
export function onEdit(change) {
	const listen = (event) => {
		edits.set(event.detail.slug, event.detail);
		change();
	};
	window.addEventListener("example:edit", listen);
	return () => window.removeEventListener("example:edit", listen);
}
