import chalk from "chalk";
import { plain } from "./plain";
import { pretty } from "./pretty";
import type { View } from "./view";

type Output = Pick<NodeJS.WriteStream, "isTTY" | "columns">;

/** A person gets color and tables. A pipe, CI or an agent gets one line per finding, unless FORCE_COLOR asks for more. */
export function viewFor(out: Output, env: NodeJS.ProcessEnv = process.env): View {
	const forced = !!env.FORCE_COLOR && env.FORCE_COLOR !== "0" && env.FORCE_COLOR !== "false";
	if (env.TERM === "dumb" || (!out.isTTY && !forced)) return plain;
	// chalk does not read it: https://no-color.org
	if (env.NO_COLOR && !forced) chalk.level = 0;
	return pretty(out.columns);
}
