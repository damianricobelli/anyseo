import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Acme: chairs that last",
	description: "Chairs made to be repaired, not replaced.",
	alternates: { canonical: "https://acme.com/" },
	openGraph: { title: "Acme: chairs that last" },
};

export default function Page() {
	return <h1>Acme</h1>;
}
