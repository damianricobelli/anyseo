import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "About",
	description: "Who makes the chairs, and where.",
	alternates: { canonical: "https://acme.com/about/" },
	openGraph: { title: "About" },
};

export default function Page() {
	return <h1>About</h1>;
}
