export const meta = ({ params }: { params: { slug?: string } }) => [
	{ title: params.slug },
	{ name: "description", content: `About ${params.slug}` },
	...(params.slug === "secret" ? [{ name: "robots", content: "noindex" }] : []),
];

export default function Page() {
	return <h1>Post</h1>;
}
