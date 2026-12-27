import { styleText } from "node:util";
import type { Progress } from "./read";

const FRAMES = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";
const BAR = 20;
type Terminal = Pick<NodeJS.WriteStream, "write" | "isTTY" | "columns">;

/** One line that moves while a site is read. It goes to stderr, and only to a person: a pipe or CI gets the report alone. */
export function progress(out: Terminal = process.stderr, env: NodeJS.ProcessEnv = process.env) {
	if (!out.isTTY || env.CI || env.TERM === "dumb") return { update: undefined, stop() {} };
	let last: Progress | undefined;
	let frame = 0;
	const draw = () => {
		if (!last) return;
		const { origin, done, total, path } = last;
		const left = `Reading ${origin}`;
		const count = total ? `  ${done}/${total} pages` : "…";
		// A line that wraps cannot be erased.
		const room = (out.columns || 80) - left.length - count.length - 6;
		const space = room > BAR + 24 && total ? room - BAR - 2 : room;
		const where = path && space > 8 ? `  ${path.length > space ? `${path.slice(0, space - 1)}…` : path}` : "";
		const text = `${left}${count}`.slice(0, (out.columns || 80) - 4);
		// Only where the path still fits next to it.
		const bar = total && room > BAR + 24 ? Math.floor((done / total) * BAR) : undefined;
		const full =
			bar === undefined ? "" : `  ${styleText("cyan", "█".repeat(bar))}${styleText("dim", "░".repeat(BAR - bar))}`;
		out.write(
			`\r\x1b[2K${styleText("cyan", FRAMES[frame % FRAMES.length] as string)} ${text}${full}${styleText("dim", where)}`,
		);
	};
	const timer = setInterval(() => {
		frame++;
		draw();
	}, 80);
	timer.unref();
	return {
		update(next: Progress) {
			const first = !last;
			last = next;
			// The timer draws the rest: a page may finish many times in one frame.
			if (first) draw();
		},
		/** Erases the line, so the report starts where it was. */
		stop() {
			clearInterval(timer);
			if (last) out.write("\r\x1b[2K");
			last = undefined;
		},
	};
}
