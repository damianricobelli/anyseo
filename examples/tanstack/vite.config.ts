import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	base: process.env.EXAMPLE_BASE,
	plugins: [tanstackStart({ prerender: { enabled: true, crawlLinks: true } }), react()],
});
