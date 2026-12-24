import type { Metadata } from "next";

export const generateStaticParams = () => [{ locale: "en" }, { locale: "es" }];
export async function generateMetadata({ params }: PageProps<"/[locale]/guide">): Promise<Metadata> {
	const { locale } = await params;
	return locale === "en"
		? {
				title: "Guide",
				description: "Look after your chair.",
				alternates: { languages: { en: "/en/guide", es: "/es/guide" } },
			}
		: { title: "Guía", description: "Cuida tu silla." };
}

export default function Page() {
	return <h1>Guide</h1>;
}
