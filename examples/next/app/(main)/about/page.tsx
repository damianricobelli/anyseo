import { about } from "../../../seo";

export const generateMetadata = about.metadata();

export default function Page() {
	return <h1>About</h1>;
}
