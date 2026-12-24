import {
	CircleAlertIcon,
	CircleCheckIcon,
	CodeXmlIcon,
	FileCodeIcon,
	MapIcon,
	SearchIcon,
	Share2Icon,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useDeferredValue, useMemo, useState } from "react";
import { Code } from "@/components/Code";
import { Flash, Lines } from "@/components/Flash";
import { FrameworkIcon } from "@/components/FrameworkIcon";
import { Move } from "@/components/Move";
import { FrameworkTabs, Strip, Tabs, TabsContent } from "@/components/Tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Live, Window } from "@/components/Window";
import { CHAIR, definition, type Field } from "@/lib/chair";
import { useFramework } from "@/lib/choice";
import { FRAMEWORKS } from "@/lib/frameworks";
import { DRAFT, type Draft, LANGUAGES, preview } from "@/lib/preview";
import { cn } from "@/lib/utils";

const VIEWS = [
	{
		id: "search",
		name: (
			<>
				<SearchIcon /> Search
			</>
		),
	},
	{
		id: "social",
		name: (
			<>
				<Share2Icon /> Shared link
			</>
		),
	},
	{
		id: "head",
		name: (
			<>
				<CodeXmlIcon /> {"<head>"}
			</>
		),
	},
	{
		id: "sitemap",
		name: (
			<>
				<MapIcon /> Sitemap
			</>
		),
	},
];
const SWITCHES = [
	["described", "It has a description"],
	["indexed", "People can find it"],
] as const;
const money = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	trailingZeroDisplay: "stripIfInteger",
});
const panel = "absolute inset-0 overflow-y-auto";

/** What is wrong with a page, as the compiler says it. */
const missing = (draft: Draft) =>
	!draft.title.trim()
		? "title"
		: draft.indexed && (!draft.described || !draft.description.trim())
			? "description"
			: undefined;

export default function Bench({ initial = DRAFT }: { initial?: Draft }) {
	const [id, choose] = useFramework();
	const framework = FRAMEWORKS.find((item) => item.id === id) ?? FRAMEWORKS[0];
	const chair = CHAIR[framework.id];
	const [file, setFile] = useState("seo");
	const [draft, setDraft] = useState(initial);
	const [field, setField] = useState<Field>("title");
	const set = (change: Partial<Draft>) => {
		setDraft((now) => ({ ...now, ...change }));
		setField(Object.keys(change)[0] as Field);
		setFile("seo");
	};
	const broken = missing(draft);
	// While it does not compile there is nothing new to publish: the last good version stays.
	const [good, setGood] = useState(broken ? DRAFT : initial);
	if (!broken && good !== draft) setGood(draft);
	const shown = useDeferredValue(good);
	const result = useMemo(() => preview(framework.route, shown), [framework, shown]);
	const rows = definition(framework.id, framework.route, draft).map(({ text, fields }) => {
		const wrong = !!broken && text.trim() === "meta: {";
		return { text, wrong, active: !!fields?.includes(field) };
	});

	return (
		<Move>
			<Tabs value={framework.id} onValueChange={(value) => choose(String(value))} className="gap-4">
				<FrameworkTabs value={framework.id} />
				<TabsContent value={framework.id} className="text-base">
					<Window title="acme" aside={<Live>Live: the library runs in your browser</Live>} className="shadow-window">
						<div className="grid @4xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
							<Tabs
								value={file}
								onValueChange={(value) => setFile(String(value))}
								className="min-w-0 gap-0 border-t @max-4xl:order-last @4xl:border-t-0 @4xl:border-r"
							>
								<div className="flex h-13 items-center border-b px-3">
									<Strip
										label="Files"
										items={[
											{
												id: "seo",
												name: (
													<>
														<FileCodeIcon className="text-sky-600 dark:text-sky-400" /> {chair.seo.split("/").at(-1)}
													</>
												),
											},
											{
												id: "page",
												name: (
													<>
														<FrameworkIcon id={framework.id} /> {chair.file.split("/").at(-1)}
													</>
												),
											},
										]}
									/>
									<code className="ml-auto hidden truncate pl-3 text-xs text-muted-foreground @lg:block">
										{file === "seo" ? chair.seo : chair.file}
									</code>
								</div>
								<div className="relative h-133 @4xl:h-auto @4xl:min-h-133 @4xl:flex-1">
									<TabsContent value="seo" className={panel}>
										<Code numbers rows={rows} label={chair.seo} className="min-h-full" />
									</TabsContent>
									<TabsContent value="page" className={panel}>
										<Code
											numbers
											rows={chair.code
												.replace('"en" | "es"', draft.languages.map((code) => `"${code}"`).join(" | "))
												.split("\n")}
											label={chair.file}
											className="min-h-full"
										/>
									</TabsContent>
								</div>
								<p
									role="status"
									className={cn(
										"flex min-h-15 items-center gap-2.5 border-t px-4 py-2 text-[0.82rem] leading-snug",
										broken ? "bg-miss-soft text-miss" : "bg-url-soft text-url",
									)}
								>
									{broken ? (
										<CircleAlertIcon className="size-4 shrink-0" />
									) : (
										<CircleCheckIcon className="size-4 shrink-0" />
									)}
									<span>
										<b className="font-semibold">{broken ? "Does not compile." : "It compiles."}</b>{" "}
										{broken ? `${broken} is missing: add it, or return index: false` : "Every route has its SEO."}
									</span>
								</p>
							</Tabs>

							<div className="min-w-0 p-5 @4xl:p-6">
								<h2 className="text-base">Edit the page</h2>
								<p className="mt-0.5 text-sm text-muted-foreground">The code and the results follow.</p>
								<div className="mt-4 grid gap-3.5">
									<div className="grid grid-cols-[1fr_8.5rem] gap-3">
										<Label className="grid gap-1.5">
											Title
											<Input
												value={draft.title}
												aria-invalid={broken === "title"}
												onChange={(event) => set({ title: event.target.value })}
												autoComplete="off"
												className="h-9"
											/>
										</Label>
										<Label className="grid gap-1.5">
											Price
											<Input
												type="number"
												min={1}
												max={99999999}
												value={draft.price || ""}
												onChange={(event) => set({ price: Math.max(0, Number(event.target.value)) })}
												className="h-9 tabular-nums"
											/>
										</Label>
									</div>
									<Label className="grid gap-1.5">
										Description
										<Input
											value={draft.description}
											disabled={!draft.described}
											aria-invalid={broken === "description"}
											onChange={(event) => set({ description: event.target.value })}
											autoComplete="off"
											className="h-9"
										/>
									</Label>
									<div className="flex flex-wrap gap-x-4 gap-y-1">
										{SWITCHES.map(([key, name]) => (
											<Label
												key={key}
												className="min-h-8 cursor-pointer gap-2 text-[0.82rem] font-normal whitespace-nowrap"
											>
												<Switch checked={draft[key]} onCheckedChange={(checked) => set({ [key]: checked })} />
												{name}
											</Label>
										))}
									</div>
									<div className="grid gap-1.5">
										<p id="languages" className="text-sm leading-none font-medium">
											Languages <span className="font-normal text-muted-foreground">as many as you need</span>
										</p>
										<ToggleGroup
											multiple
											aria-labelledby="languages"
											variant="outline"
											size="sm"
											spacing={1.5}
											value={draft.languages}
											onValueChange={(chosen) =>
												set({
													languages: Object.keys(LANGUAGES).filter((code) => code === "en" || chosen.includes(code)),
												})
											}
											className="w-full flex-wrap"
										>
											{Object.entries(LANGUAGES).map(([code, name]) => (
												<ToggleGroupItem
													key={code}
													value={code}
													aria-label={code === "en" ? `${code}: ${name}, the default` : `${code}: ${name}`}
													title={name}
													disabled={code === "en"}
													className="min-w-9 font-mono text-xs disabled:opacity-100 aria-pressed:border-primary/50 aria-pressed:bg-primary/10 aria-pressed:text-primary"
												>
													{code}
												</ToggleGroupItem>
											))}
										</ToggleGroup>
									</div>
								</div>

								<Tabs
									defaultValue="search"
									className={cn("mt-5 gap-0 border-t pt-5 transition-opacity duration-200", broken && "opacity-45")}
								>
									<Strip label="Where it ends up" items={VIEWS} />
									<div className="relative mt-4 h-62">
										<TabsContent value="search" className={panel}>
											<AnimatePresence mode="popLayout" initial={false}>
												{result.indexable ? (
													<m.div
														key="hit"
														initial={{ opacity: 0, scale: 0.97 }}
														animate={{ opacity: 1, scale: 1 }}
														exit={{ opacity: 0, scale: 0.97 }}
														className="w-full rounded-xl border p-5 font-[arial,sans-serif]"
													>
														<div className="flex items-center gap-3">
															<span
																aria-hidden
																className="grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
															>
																A
															</span>
															<p className="min-w-0 text-[0.82rem] leading-tight">
																Acme
																<Flash
																	as="cite"
																	value={result.url}
																	className="block w-fit max-w-full truncate text-muted-foreground not-italic"
																>
																	{result.url.replace(/\/$/, "").replace("https://", "").replaceAll("/", " › ")}
																</Flash>
															</p>
														</div>
														{/* Google cuts them too. The whole text is in the <head> tab. */}
														<Flash
															as="p"
															value={result.title}
															className="mt-2.5 mb-1 line-clamp-1 w-fit text-xl leading-snug wrap-anywhere text-primary"
														/>
														<Flash
															as="p"
															value={result.description ?? ""}
															className="line-clamp-2 w-fit text-[0.9rem] leading-normal wrap-anywhere"
														/>
														<Flash
															as="p"
															value={`${money.format(shown.price || 1)} · In stock`}
															className="mt-1.5 w-fit text-sm text-muted-foreground tabular-nums"
														/>
													</m.div>
												) : (
													<m.p
														key="gone"
														initial={{ opacity: 0, scale: 0.97 }}
														animate={{ opacity: 1, scale: 1 }}
														exit={{ opacity: 0, scale: 0.97 }}
														className="w-full rounded-xl border border-dashed px-5 py-12 text-center text-sm text-muted-foreground"
													>
														Not in search. Whoever has the link still opens it.
													</m.p>
												)}
											</AnimatePresence>
										</TabsContent>
										<TabsContent value="social" className={panel}>
											<div className="max-w-sm overflow-hidden rounded-xl border">
												<div className="dots grid h-28 place-items-center bg-muted/60">
													<span className="text-4xl font-semibold tracking-tighter text-primary">Acme</span>
												</div>
												<div className="border-t px-4 py-3 text-sm leading-normal">
													<p className="text-xs text-muted-foreground">acme.com</p>
													<Flash
														as="p"
														value={result.social}
														className="line-clamp-2 w-fit font-semibold wrap-anywhere"
													/>
													<Flash
														as="p"
														value={result.description ?? ""}
														className="line-clamp-2 w-fit wrap-anywhere text-muted-foreground"
													/>
												</div>
											</div>
										</TabsContent>
										<TabsContent value="head" className={cn(panel, "rounded-xl border bg-background")}>
											<Lines text={result.head} label="The page's head" />
										</TabsContent>
										<TabsContent value="sitemap" className={cn(panel, "rounded-xl border bg-background")}>
											<Lines text={result.sitemap} label="The sitemap" />
										</TabsContent>
									</div>
								</Tabs>
							</div>
						</div>
					</Window>
				</TabsContent>
			</Tabs>
		</Move>
	);
}
