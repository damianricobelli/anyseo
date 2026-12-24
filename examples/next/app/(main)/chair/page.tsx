import { chair } from "../../../seo";

export const generateMetadata = chair.metadata();

export default function Page() {
	return (
		<>
			<chair.JsonLd />
			<h1>The chair</h1>
		</>
	);
}
