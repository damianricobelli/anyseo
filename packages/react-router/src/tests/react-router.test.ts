import { expect, test } from "vitest";
import { defineSite, product } from "../index";

const site = defineSite({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
interface Data {
	title: string;
	draft?: boolean;
}
const post = site.page("/blog/:slug" as never, {
	meta: ({ title, draft }: Data) =>
		draft
			? { index: false, title }
			: { title, description: "d", schema: [product({ name: title, offers: { price: 1, currency: "USD" } })] },
}) as any;

test("descriptors", () => {
	const tags = post.meta({ params: { slug: "a" }, loaderData: { title: "A" } });
	expect(tags).toContainEqual({ title: "A · Acme" });
	expect(tags).toContainEqual({ tagName: "link", rel: "canonical", href: "https://acme.com/blog/a" });
	expect(tags.some((tag: object) => "script:ld+json" in tag)).toBe(true);
});
test("a failed loader leaves the site name and no noindex", () => {
	expect(post.meta({ params: { slug: "a" }, loaderData: undefined })).toEqual([{ title: "Acme" }]);
});
