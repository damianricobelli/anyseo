import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Draws every option in one cell and shows one, so the space is always that of the largest. */
export function Stack({
	items,
	active,
	className,
}: {
	items: readonly { id: string; content: ReactNode }[];
	active: string;
	className?: string;
}) {
	return (
		<div className={cn("grid", className)}>
			{items.map((item) => (
				<div
					key={item.id}
					aria-hidden={item.id !== active}
					className={cn("min-w-0 [grid-area:1/1]", item.id !== active && "invisible")}
				>
					{item.content}
				</div>
			))}
		</div>
	);
}
