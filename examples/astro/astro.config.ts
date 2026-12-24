import anyseo from "@anyseo/astro/integration";
import { defineConfig } from "astro/config";

export default defineConfig({ site: "https://acme.com", base: process.env.EXAMPLE_BASE, integrations: [anyseo()] });
