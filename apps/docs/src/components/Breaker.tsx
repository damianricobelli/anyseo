import { CheckIcon, MapIcon, WrenchIcon } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useMemo, useState } from "react";
import { Lines } from "@/components/Flash";
import { Move } from "@/components/Move";
import { Strip, Tabs, TabsContent } from "@/components/Tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Live, Window } from "@/components/Window";
import { MISTAKES, type Mistake } from "@/lib/frameworks";
import { FOUND_BY, inspect, NAMES } from "@/lib/shop";
import { cn } from "@/lib/utils";

const ALL = Object.keys(MISTAKES) as Mistake[];

export default function Breaker() {
	const [mistakes, setMistakes] = useState<ReadonlySet<Mistake>>(
		new Set<Mistake>(["no-metadata", "draft-in-sitemap", "redirect-in-sitemap"]),
	);
	const [typed, setTyped] = useState(false);
	const toggle = (mistake: Mistake, on: boolean) => {
		const next = new Set(mistakes);
		if (on) next.add(mistake);
		else next.delete(mistake);
		setMistakes(next);
	};
	/** With the definitions in place, only what is written by hand can still go wrong. */
	const stopped = (mistake: Mistake) => typed && mistake !== "redirect-in-sitemap";
	const live = useMemo(
		() => new Set([...mistakes].filter((mistake) => !typed || mistake === "redirect-in-sitemap")),
		[mistakes, typed],
	);
	const report = useMemo(() => inspect(live), [live]);
	const json = JSON.stringify(
		{
			ok: report.ok,
			errors: report.errors,
			issues: report.issues.map(({ code, path, message, fix, evidence }) => ({ code, path, message, fix, evidence })),
		},
		null,
		2,
	);

	return (
		<Move>
			<Window title="anyseo check https://acme.com" aside={<Live />}>
				<div className="grid @4xl:grid-cols-[21rem_15rem_minmax(0,1fr)]">
					<div className="p-5">
						<Label className="cursor-pointer items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/7 px-3.5 py-3 text-sm font-semibold">
							Build it with anyseo
							<Switch checked={typed} onCheckedChange={setTyped} />
						</Label>
						<ul className="mt-3">
							{ALL.map((mistake) => (
								<li key={mistake} className="border-b last:border-0">
									<Label
										className={cn(
											"min-h-16 cursor-pointer justify-between gap-3 py-2 text-sm leading-snug font-normal",
											stopped(mistake) && "cursor-default text-muted-foreground",
										)}
									>
										<span>
											{MISTAKES[mistake].name}
											{stopped(mistake) && <span className="block text-sm text-url">{MISTAKES[mistake].with}</span>}
										</span>
										<Switch
											checked={live.has(mistake)}
											disabled={stopped(mistake)}
											onCheckedChange={(on) => toggle(mistake, on)}
										/>
									</Label>
								</li>
							))}
						</ul>
					</div>

					<div className="border-t p-5 @4xl:border-t-0 @4xl:border-l">
						<h3 className="text-base">The shop</h3>
						<ul className="mt-3 grid gap-1 text-sm">
							{Object.entries(NAMES).map(([path, name]) => {
								const wrong = report.issues.filter((issue) => issue.path === path).length;
								return (
									<li
										key={path}
										className={cn(
											"flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 transition-colors duration-200",
											wrong && "bg-miss-soft text-miss",
										)}
									>
										<span className="min-w-0">
											<code className="block truncate text-[0.8rem]">{path}</code>
											<span className={cn("block text-xs", !wrong && "text-muted-foreground")}>{name}</span>
										</span>
										{report.sitemap.includes(path) && (
											<MapIcon className="size-3.5 shrink-0 opacity-70" role="img" aria-label="In the sitemap" />
										)}
									</li>
								);
							})}
						</ul>
						<p className="note mt-3 flex items-center gap-1.5 px-2.5">
							<MapIcon className="size-3.5" aria-hidden /> In the sitemap
						</p>
					</div>

					<Tabs defaultValue="you" className="min-w-0 gap-0 border-t bg-background @4xl:border-t-0 @4xl:border-l">
						<div className="flex h-14 items-center justify-between border-b px-4">
							<Strip
								label="Who reads the report"
								items={[
									{ id: "you", name: "For you" },
									{ id: "agent", name: "For your agent" },
								]}
							/>
							<span
								role="status"
								className={cn(
									"text-sm font-semibold whitespace-nowrap tabular-nums transition-colors",
									report.ok ? "text-url" : "text-miss",
								)}
							>
								{report.errors} {report.errors === 1 ? "error" : "errors"}
							</span>
						</div>
						<TabsContent value="you" className="relative h-124 overflow-y-auto p-4">
							<AnimatePresence initial={false}>
								{report.issues.length === 0 && (
									<m.div
										key="done"
										initial={{ opacity: 0, scale: 0.95 }}
										animate={{ opacity: 1, scale: 1, transition: { delay: 0.12 } }}
										exit={{ opacity: 0, transition: { duration: 0.1 } }}
										className="absolute inset-0 grid place-content-center justify-items-center gap-3 text-center"
									>
										<span className="grid size-12 place-items-center rounded-full bg-url-soft text-url">
											<CheckIcon className="size-6" />
										</span>
										<p className="max-w-60 text-base">Nothing to fix. Break something and see what it says.</p>
									</m.div>
								)}
							</AnimatePresence>
							<ul className="relative grid gap-2.5">
								<AnimatePresence mode="popLayout" initial={false}>
									{report.issues.map((issue) => {
										const mistake = FOUND_BY[issue.rule];
										return (
											<m.li
												key={issue.code + issue.path}
												layout
												initial={{ opacity: 0, scale: 0.97 }}
												animate={{ opacity: 1, scale: 1 }}
												exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
												className="w-full rounded-xl border bg-card p-3.5"
											>
												<p className="flex flex-wrap items-center gap-2 font-mono text-[0.8rem]">
													<Badge variant={issue.severity === "error" ? "destructive" : "secondary"}>{issue.code}</Badge>
													{issue.path}
												</p>
												<p className="mt-2 text-sm font-medium">{issue.message}</p>
												<div className="mt-1 flex items-end justify-between gap-3">
													<p className="text-sm text-muted-foreground">{issue.fix}</p>
													{mistake && (
														<Button variant="outline" size="sm" onClick={() => toggle(mistake, false)}>
															<WrenchIcon data-icon="inline-start" /> Fix
														</Button>
													)}
												</div>
											</m.li>
										);
									})}
								</AnimatePresence>
							</ul>
						</TabsContent>
						<TabsContent value="agent" className="h-124 overflow-y-auto">
							<Lines text={json} label="anyseo check --json" />
						</TabsContent>
					</Tabs>
				</div>
			</Window>
		</Move>
	);
}
