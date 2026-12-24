import type { MetadataRoute } from "next";

const paths = ["/", "/about", "/old", "/en/guide", "/es/guide", "/blog/hello", "/blog/secret"];
export default function sitemap(): MetadataRoute.Sitemap {
	return paths.map((path) => ({ url: `https://acme.com${path}` }));
}
