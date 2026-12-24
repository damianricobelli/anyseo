import anyseo from "@anyseo/astro/integration";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import code from "astro-expressive-code";

export default defineConfig({
	site: "https://anyseo.vercel.app",
	trailingSlash: "always",
	vite: { plugins: [tailwindcss()] },
	integrations: [anyseo(), react(), code(), mdx()],
});
