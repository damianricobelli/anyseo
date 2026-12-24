import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

export default defineConfig({ site: "https://acme.com", integrations: [sitemap()], redirects: { "/old": "/about" } });
