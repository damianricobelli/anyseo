import { guide } from "../../../seo";

export const dynamicParams = false;
export const generateStaticParams = () => [{ locale: "en" }, { locale: "es" }];
export const generateMetadata = guide.metadata();

export default function Page() {
	return <h1>Guide</h1>;
}
