export const meta = () => [
	{ title: "The chair" },
	{ name: "description", content: "One chair, made well." },
	{ "script:ld+json": { "@context": "https://schema.org", "@type": "Product", name: "The chair" } },
];

export default function Page() {
	return <h1>The chair</h1>;
}
