import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A small highlighter for the snippets of the home, line by line. It is not a parser: it reads well on the code we wrote. */
const RULES: [RegExp, string][] = [
	[/^(\/\/.*|<!--.*?-->|\{\/\*.*?\*\/\})/, "text-muted-foreground"],
	[/^("(?:[^"\\]|\\.)*"|'[^']*'|`[^`]*`)/, "text-emerald-700 dark:text-emerald-300"],
	[
		/^(?:import|from|export|default|const|return|class|new|async|await|function|true|false|this|readonly|if)\b/,
		"text-violet-700 dark:text-violet-300",
	],
	[/^@?[A-Za-z_$][\w$]*(?=\()/, "text-sky-700 dark:text-sky-300"],
	[/^<\/?[A-Za-z][\w.]*|^\/?>/, "text-amber-700 dark:text-amber-300"],
	[/^\d[\d.]*\b/, "text-amber-700 dark:text-amber-300"],
	[/^[{}()[\]<>;,.:=?&|+*%/-]+/, "text-foreground/60"],
	[/^[A-Za-z_$][\w$]*/, ""],
	[/^\s+/, ""],
];

export function Tokens({ line }: { line: string }): ReactNode {
	const parts: ReactNode[] = [];
	let rest = line;
	while (rest) {
		let text = rest.slice(0, 1);
		let color = "";
		for (const [rule, name] of RULES) {
			const found = rule.exec(rest)?.[0];
			if (!found) continue;
			[text, color] = [found, name];
			break;
		}
		parts.push(
			color ? (
				<span key={parts.length} className={color}>
					{text}
				</span>
			) : (
				text
			),
		);
		rest = rest.slice(text.length);
	}
	return parts.length ? parts : " ";
}

export interface Row {
	text: string;
	/** The line that the reader is changing. */
	active?: boolean;
	wrong?: boolean;
	/** Who a line belongs to: the framework's data, or anyseo. */
	part?: "load" | "seo";
}

export function Code({
	rows,
	label,
	numbers,
	className,
}: {
	rows: readonly (string | Row)[];
	label: string;
	numbers?: boolean;
	className?: string;
}) {
	return (
		<pre
			// biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, and the keyboard has to reach it
			tabIndex={0}
			role="region"
			aria-label={label}
			className={cn(
				"overflow-auto py-4 text-[0.8rem] leading-[1.4rem] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
				className,
			)}
		>
			<code className="block w-fit min-w-full">
				{rows.map((item, index) => {
					const row = typeof item === "string" ? { text: item } : item;
					return (
						<span
							key={index}
							className={cn(
								"block border-l-2 border-transparent pr-5 whitespace-pre transition-colors duration-200",
								numbers ? "pl-2" : "pl-4",
								row.active && "border-primary bg-primary/7",
								row.part === "load" && "border-amber-500 bg-amber-500/8",
								row.part === "seo" && "border-primary bg-primary/8",
								row.wrong && "border-miss bg-miss-soft",
							)}
						>
							{numbers && (
								<span aria-hidden className="mr-4 inline-block w-6 text-right text-muted-foreground/80 select-none">
									{index + 1}
								</span>
							)}
							<Tokens line={row.text} />
						</span>
					);
				})}
			</code>
		</pre>
	);
}
