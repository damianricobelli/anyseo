import type { Report } from "../audit";
import type { explain } from "../commands";
import type { Comparison } from "../compare";
import type { init } from "../init";

export interface Context {
	/** What was read, as the person wrote it. Absent for the project's own build. */
	target?: string;
	/** How long it took, in milliseconds. */
	took?: number;
	/** Every page of each problem, and not the first ones. */
	all?: boolean;
	/** The `--max` it ran with. */
	max?: number;
	/** `--strict`: warnings fail too. */
	strict?: boolean;
	dryRun?: boolean;
}
/** Each command as text. One for people in a terminal, and one for pipes and CI. */
export interface View {
	help(text: string): string;
	check(report: Report, context: Context): string;
	diff(result: Comparison, context: Context): string;
	explain(page: Awaited<ReturnType<typeof explain>>, context: Context): string;
	init(result: Awaited<ReturnType<typeof init>>, context: Context): string;
	emit(files: readonly string[]): string;
	error(message: string): string;
}

/** The pages to ask for so that none is left out. */
export const enough = (report: Report, max = 500) => max + (report.skipped ?? 0);
