import { getCollection } from "astro:content";
import { nameOf } from "./lib/nav";
import { idOf, parse } from "./lib/versions";
import { audit, docs, docsHome, home, site } from "./seo";

export const app = site.app(
	[
		home,
		audit,
		docsHome,
		docs.list(async () =>
			(await getCollection("docs")).map(({ id, data }) => {
				const { version, scope } = parse(id);
				return {
					params: { slug: id },
					data: { ...data, framework: nameOf(scope), home: idOf(version, scope), scope },
				};
			}),
		),
	],
	// The live examples are copies of a made-up shop.
	{ robots: { disallow: ["/live/"] }, ignore: ["/dev/landing/[data]"] },
);
