import { defineConfig } from "tsup";

export default defineConfig((options) => ({
	entry: ["src/index.ts", "src/schema.ts", "src/types.ts", "src/node.ts", "src/check.ts"],
	format: ["esm"],
	dts: true,
	clean: !options.watch,
	treeshake: true,
	splitting: true,
	tsconfig: "tsconfig.json",
}));
