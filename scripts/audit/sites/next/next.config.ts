import type { NextConfig } from "next";

export default {
	redirects: async () => [{ source: "/old", destination: "/about", permanent: true }],
	// This repository also has TypeScript 7, which Next does not run yet.
	typescript: { ignoreBuildErrors: true },
} satisfies NextConfig;
