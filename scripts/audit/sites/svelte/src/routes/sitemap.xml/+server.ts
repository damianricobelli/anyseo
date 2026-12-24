export const prerender = true;
const paths = ["/", "/about", "/old", "/en/guide", "/es/guide", "/blog/hello", "/blog/secret"];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>https://acme.com${path}</loc></url>`).join("")}</urlset>`;

export const GET = () => new Response(sitemap, { headers: { "content-type": "application/xml" } });
