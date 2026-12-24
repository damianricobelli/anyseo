import type { Metadata } from "next";

export const generateStaticParams = () => [{ slug: "hello" }, { slug: "secret" }];
export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
	const { slug } = await params;
	return { title: slug, description: `About ${slug}`, robots: slug === "secret" ? { index: false } : undefined };
}

export default function Page() {
	return <h1>Post</h1>;
}
