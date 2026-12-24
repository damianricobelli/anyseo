import type { NextConfig } from "next";

export default {
	output: "export",
	trailingSlash: true,
	// `pnpm typecheck` does it.
	typescript: { ignoreBuildErrors: true },
} satisfies NextConfig;
