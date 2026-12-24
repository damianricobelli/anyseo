import { type ElementType, type ReactNode, useRef } from "react";
import { Tokens } from "@/components/Code";
import { cn } from "@/lib/utils";

/** Marks its text for a moment each time it changes, and never on the first draw. */
export function Flash({
	as: Tag = "span",
	value,
	children,
	className,
}: {
	as?: ElementType;
	value: string;
	children?: ReactNode;
	className?: string;
}) {
	const first = useRef(value);
	const changed = useRef(false);
	if (first.current !== value) changed.current = true;
	return (
		<Tag key={value} className={cn("rounded-sm", changed.current && "animate-flash", className)}>
			{children ?? value}
		</Tag>
	);
}

/** Code whose changed lines light up. */
export function Lines({ text, label }: { text: string; label: string }) {
	const seen = useRef<{ now: string; before?: Set<string> }>({ now: text });
	if (seen.current.now !== text) seen.current = { now: text, before: new Set(seen.current.now.split("\n")) };
	const { before } = seen.current;
	return (
		<pre
			// biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, and the keyboard has to reach it
			tabIndex={0}
			role="region"
			aria-label={label}
			className="overflow-x-auto p-4 text-[0.78rem] leading-6"
		>
			<code className="block w-fit min-w-full">
				{text.split("\n").map((line, index) => (
					<span
						key={`${index}${line}`}
						className={cn("block rounded-sm px-1 whitespace-pre", before && !before.has(line) && "animate-flash")}
					>
						<Tokens line={line} />
					</span>
				))}
			</code>
		</pre>
	);
}
