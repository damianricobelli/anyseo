import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
	base: process.env.EXAMPLE_BASE && `${process.env.EXAMPLE_BASE}/`,
	plugins: [reactRouter()],
});
