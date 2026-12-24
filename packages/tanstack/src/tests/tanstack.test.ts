import { afterEach, expect, test, vi } from "vitest";
import { defineSite, product } from "../index";

const site = defineSite({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
interface Data {
	title: string;
	draft?: boolean;
}
const post = site.page("/blog/$slug" as never, {
	meta: ({ title, draft }: Data) =>
		draft
			? { index: false, title }
			: { title, description: "d", schema: [product({ name: title, offers: { price: 1, currency: "USD" } })] },
}) as any;

afterEach(() => vi.restoreAllMocks());
test("head", () => {
	const { meta, links } = post.head({ params: { slug: "a" }, loaderData: { title: "A" } });
	expect(meta).toContainEqual({ title: "A · Acme" });
	expect(links).toContainEqual({ rel: "canonical", href: "https://acme.com/blog/a" });
});
test("a route without a loader is called out in development, a pending one is not", () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	post.head({ params: { slug: "b" }, match: { status: "pending" } });
	expect(warn).not.toHaveBeenCalled();
	post.head({ params: { slug: "b" }, match: { status: "success" } });
	expect(warn.mock.calls[0]?.join(" ")).toContain("SEO102");
});
