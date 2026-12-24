// Checked by `pnpm typecheck`: if the router's types stopped arriving, these errors would not exist.
import { about, blogPost, chair, guide, home, site } from "./seo";

// @ts-expect-error Unknown route
site.page("/nope", { meta: { title: "No", description: "No" } });
// @ts-expect-error The parameter is called slug
blogPost.url({ id: "hello" });
// @ts-expect-error Route without SEO: /about
site.app([home, chair, guide, blogPost.list(false)]);
// @ts-expect-error Missing .list()
site.app([home, about, chair, guide, blogPost]);
