import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The frame of an editor or a terminal. */
export function Window({
	title,
	aside,
	verdict,
	children,
	className,
}: {
	title: ReactNode;
	aside?: ReactNode;
	verdict?: { text: string; wrong: boolean };
	children: ReactNode;
	className?: string;
}) {
	return (
		<div className={cn("@container overflow-hidden rounded-2xl border bg-card shadow-lg shadow-black/5", className)}>
			<div className="flex h-11 items-center gap-3 border-b bg-muted/60 px-4">
				<span aria-hidden className="flex gap-1.5 *:size-2.5 *:rounded-full *:bg-foreground/15">
					<i />
					<i />
					<i />
				</span>
				<span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{title}</span>
				{verdict && (
					<span
						className={cn(
							"shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
							verdict.wrong ? "bg-miss-soft text-miss" : "bg-url-soft text-url",
						)}
					>
						{verdict.text}
					</span>
				)}
				{aside}
			</div>
			{children}
		</div>
	);
}

export const Live = ({ children = "Live" }: { children?: ReactNode }) => (
	<span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
		<i aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
		{children}
	</span>
);
