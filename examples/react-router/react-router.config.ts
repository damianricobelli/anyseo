import type { Config } from "@react-router/dev/config";

export default {
	ssr: false,
	basename: `${process.env.EXAMPLE_BASE ?? ""}/`,
	prerender: [
		"/",
		"/about",
		"/chair",
		"/en/guide",
		"/es/guide",
		"/blog/hello",
		"/blog/chairs",
		"/blog/secret",
		"/sitemap.xml",
		"/robots.txt",
	],
} satisfies Config;
