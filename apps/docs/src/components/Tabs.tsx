import { Tabs as Primitive } from "@base-ui/react/tabs";
import { type ReactNode, useEffect, useRef } from "react";
import { FrameworkIcon } from "@/components/FrameworkIcon";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { FRAMEWORKS } from "@/lib/frameworks";
import { cn } from "@/lib/utils";

export { Tabs, TabsContent };

const tab =
	"flex h-8 flex-none items-center gap-1.5 rounded-md border border-transparent px-3 text-[0.82rem] font-medium whitespace-nowrap [&_svg]:size-3.5!";

/**
 * One option out of a few, on shadcn's tabs. The selected look is a second copy of the list, cut to
 * the tab in use: background and text change along one edge, and nothing takes part in the layout.
 * From the keyboard it jumps, since arrows are pressed many times in a row.
 */
export function Strip({
	label,
	items,
	className,
}: {
	label: string;
	items: readonly { id: string; name: ReactNode }[];
	className?: string;
}) {
	return (
		<Primitive.List
			aria-label={label}
			className={cn(
				"group/strip relative flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-lg bg-muted p-1 [scrollbar-width:none]",
				className,
			)}
		>
			{items.map((item) => (
				<TabsTrigger
					key={item.id}
					value={item.id}
					className={cn(
						tab,
						"py-0 text-muted-foreground after:hidden data-active:bg-transparent data-active:shadow-none dark:data-active:border-transparent dark:data-active:bg-transparent",
					)}
				>
					{item.name}
				</TabsTrigger>
			))}
			<Primitive.Indicator
				renderBeforeHydration
				aria-hidden
				className="pointer-events-none absolute top-0 left-0 flex w-max gap-0.5 bg-card p-1 text-foreground transition-[clip-path] dark:bg-[color-mix(in_oklch,var(--foreground)_14%,var(--card))] duration-200 ease-(--ease-in-out) [clip-path:inset(var(--active-tab-top)_calc(100%-var(--active-tab-left)-var(--active-tab-width))_calc(100%-var(--active-tab-top)-var(--active-tab-height))_var(--active-tab-left)_round_6px)] group-has-focus-visible/strip:transition-none motion-reduce:transition-none"
			>
				{items.map((item) => (
					<span key={item.id} className={tab}>
						{item.name}
					</span>
				))}
			</Primitive.Indicator>
		</Primitive.List>
	);
}

/** The eight frameworks, by their logos. The list scrolls on a phone and keeps the chosen one in view. */
export function FrameworkTabs({ value, className }: { value: string; className?: string }) {
	const list = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const box = list.current;
		const chosen = box?.querySelector<HTMLElement>(`[data-framework="${value}"]`);
		if (!box || !chosen || box.scrollWidth <= box.clientWidth) return;
		box.scrollTo({ left: chosen.offsetLeft - (box.clientWidth - chosen.offsetWidth) / 2 });
	}, [value]);
	return (
		<Primitive.List
			ref={list}
			aria-label="Your framework"
			className={cn(
				"relative -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0",
				className,
			)}
		>
			{FRAMEWORKS.map((item) => (
				<TabsTrigger
					key={item.id}
					value={item.id}
					data-framework={item.id}
					className="h-9 flex-none gap-2 rounded-full border border-transparent px-3.5 text-sm font-medium text-muted-foreground transition-[color,background-color,border-color,transform] duration-150 after:hidden hover:text-foreground active:scale-[0.97] data-active:border-border data-active:bg-card data-active:text-foreground data-active:shadow-xs motion-reduce:active:scale-100 dark:data-active:border-border dark:data-active:bg-card pointer-coarse:h-11"
				>
					<FrameworkIcon id={item.id} />
					{item.name}
				</TabsTrigger>
			))}
		</Primitive.List>
	);
}
