import { index, type RouteConfig, route } from "@react-router/dev/routes";

export default [
	index("routes/home.tsx"),
	route("about", "routes/about.tsx"),
	route("chair", "routes/chair.tsx"),
	route(":locale/guide", "routes/guide.tsx"),
	route("blog/:slug", "routes/post.tsx"),
	route("old", "routes/old.ts"),
	route("sitemap.xml", "routes/sitemap.ts"),
] satisfies RouteConfig;
