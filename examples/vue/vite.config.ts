import anyseo from "@anyseo/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import router from "vue-router/vite";

export default defineConfig({
	base: process.env.EXAMPLE_BASE,
	plugins: [router({ routesFolder: "src/pages", dts: "typed-router.d.ts" }), vue(), anyseo()],
});
