import type { NextConfig } from "next";

export default {
	output: "export",
	trailingSlash: true,
	basePath: process.env.EXAMPLE_BASE,
	// `pnpm typecheck` does it, with the types of `next typegen`.
	typescript: { ignoreBuildErrors: true },
} satisfies NextConfig;
