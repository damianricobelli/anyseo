import { index, type RouteConfig, route } from "@react-router/dev/routes";

export default [
	index("routes/home.tsx"),
	route("about", "routes/about.tsx"),
	route("chair", "routes/chair.tsx"),
	route(":locale/guide", "routes/guide.tsx"),
	route("blog/:slug", "routes/post.tsx"),
	route("sitemap.xml", "routes/sitemap.ts", { id: "sitemap" }),
	route("robots.txt", "routes/sitemap.ts", { id: "robots" }),
] satisfies RouteConfig;
