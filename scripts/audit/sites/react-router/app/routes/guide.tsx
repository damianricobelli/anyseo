export const meta = ({ params }: { params: { locale?: string } }) =>
	params.locale === "en"
		? [
				{ title: "Guide" },
				{ name: "description", content: "Look after your chair." },
				{ tagName: "link", rel: "alternate", hrefLang: "es", href: "https://acme.com/es/guide" },
			]
		: [{ title: "Guía" }, { name: "description", content: "Cuida tu silla." }];

export default function Page() {
	return <h1>Guide</h1>;
}
