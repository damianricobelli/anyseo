import { CheckIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { FrameworkTabs, Tabs, TabsContent } from "@/components/Tabs";
import defaultAudit from "@/data/audit.json";
import { useFramework } from "@/lib/choice";
import { MISTAKES, type Mistake } from "@/lib/frameworks";
import { cn } from "@/lib/utils";

const rows = Object.keys(MISTAKES) as Mistake[];

function Outcome({ good, title, on, children }: { good: boolean; title: string; on: string; children: ReactNode }) {
	return (
		<div className="flex gap-3">
			<span
				aria-hidden
				className={cn(
					"mt-px grid size-6 shrink-0 place-items-center rounded-full",
					good ? "bg-url-soft text-url" : "bg-miss-soft text-miss",
				)}
			>
				{good ? <CheckIcon className="size-3.5" /> : <XIcon className="size-3.5" />}
			</span>
			<div className="min-w-0">
				<p className={cn("font-semibold", good ? "text-url" : "text-miss")}>
					<span className="font-medium text-muted-foreground lg:sr-only">{on}: </span>
					{title}
				</p>
				<p className="mt-0.5 leading-relaxed text-muted-foreground">{children}</p>
			</div>
		</div>
	);
}

/** The audit, read from the framework that the reader uses. */
export default function Mistakes({ audit = defaultAudit }: { audit?: typeof defaultAudit }) {
	const [id, choose] = useFramework();
	const result = audit.results.find((item) => item.id === id);
	if (!result) return null;
	const live = result.live as Record<Mistake, boolean>;
	const prerendered =
		"prerendered" in result ? (result.prerendered as Record<Mistake, boolean> | undefined) : undefined;
	const missed = rows.filter((row) => live[row]).length;
	const columns = "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-8";
	return (
		<Tabs value={id} onValueChange={(value) => choose(String(value))} className="gap-5 text-base">
			<FrameworkTabs value={id} />
			<TabsContent value={id} className="overflow-hidden rounded-2xl border bg-card text-sm shadow-lg shadow-black/5">
				<p className="border-b px-5 py-5 text-lg leading-snug font-semibold tracking-tight text-balance sm:px-6">
					<span className="text-miss tabular-nums">
						{missed} of {rows.length}
					</span>{" "}
					reached the live site with {result.name}, and the build showed no warning
				</p>
				<div
					aria-hidden
					className={cn("hidden border-b bg-muted/50 px-6 py-3 font-medium text-muted-foreground lg:grid", columns)}
				>
					<span>The mistake we made</span>
					<span>{result.name} alone</span>
					<span className="text-primary">With anyseo</span>
				</div>
				<ul>
					{rows.map((row) => {
						const mistake = MISTAKES[row];
						return (
							<li key={row} className={cn("grid gap-4 border-b px-5 py-5 last:border-0 sm:px-6 lg:min-h-28", columns)}>
								<h3 className="text-base leading-snug font-semibold tracking-[-0.01em] text-balance">{mistake.name}</h3>
								{live[row] ? (
									<Outcome good={false} on={result.name} title="Went live, no warning">
										{mistake.live}
										{prerendered && !prerendered[row] && " Prerendering the site avoids it."}
									</Outcome>
								) : (
									<Outcome good on={result.name} title="Did not happen">
										Its sitemap comes from the pages that it builds.
									</Outcome>
								)}
								<Outcome good on="With anyseo" title={mistake.with}>
									{mistake.how}
								</Outcome>
							</li>
						);
					})}
				</ul>
			</TabsContent>
		</Tabs>
	);
}
