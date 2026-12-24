export const metadata = { title: "The chair", description: "One chair, made well." };
const product = { "@context": "https://schema.org", "@type": "Product", name: "The chair" };

export default function Page() {
	return (
		<>
			<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(product) }} />
			<h1>The chair</h1>
		</>
	);
}
