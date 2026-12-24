import { defineConfig } from "tsup";

export default defineConfig((options) => ({
	entry: ["src/index.ts", "src/engine.ts", "src/cli.ts"],
	format: ["esm"],
	dts: true,
	clean: !options.watch,
	treeshake: true,
	splitting: true,
	tsconfig: "tsconfig.json",
}));
