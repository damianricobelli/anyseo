import { getCollection } from "astro:content";
import { audit, docs, home, site } from "./seo";

export const app = site.app(
	[
		home,
		audit,
		docs.list(async () => (await getCollection("docs")).map(({ id, data }) => ({ params: { slug: id }, data }))),
	],
	// The live examples are copies of a made-up shop.
	{ robots: { disallow: ["/live/"] }, ignore: ["/dev/landing/[data]"] },
);
