import { Popover as Primitive } from "@base-ui/react/popover";
import { CheckIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { FrameworkIcon } from "@/components/FrameworkIcon";
import { PopoverContent, PopoverDescription, PopoverTitle } from "@/components/ui/popover";
import defaultAudit from "@/data/audit.json";
import { docsPath } from "@/lib/choice";
import { type FrameworkId, MISTAKES, type Mistake } from "@/lib/frameworks";
import { cn } from "@/lib/utils";

const rows = Object.keys(MISTAKES) as Mistake[];
type Result = (typeof defaultAudit.results)[number];
interface Cell {
	row: Mistake;
	result?: Result;
}
const isLive = (result: Result, row: Mistake) => (result.live as Record<Mistake, boolean>)[row];
/** It depends on how the site is built. */
const isHalf = (result: Result, row: Mistake) =>
	isLive(result, row) &&
	"prerendered" in result &&
	!!result.prerendered &&
	!(result.prerendered as Record<Mistake, boolean>)[row];
const popover = Primitive.createHandle<Cell>();

function Detail({ row, result }: Cell) {
	const mistake = MISTAKES[row];
	const live = result && isLive(result, row);
	return (
		<>
			<PopoverTitle className="text-base font-semibold">
				{result ? `${mistake.name}, in ${result.name}` : `${mistake.name}, with anyseo`}
			</PopoverTitle>
			{result ? (
				<>
					<PopoverDescription className="text-foreground">
						{live
							? mistake.live
							: `It does not get through: this sitemap comes from the pages that ${result.name} builds.`}
						{isHalf(result, row) && " If you prerender the site, Nuxt SEO reads the tag and leaves the page out."}
					</PopoverDescription>
					<p className="text-muted-foreground">
						Sitemap: {result.sitemap}.{" "}
						{Object.entries(result.versions)
							.map(([name, version]) => `${name} ${version}`)
							.join(", ")}
						.
					</p>
				</>
			) : (
				<>
					<PopoverDescription className="text-foreground">{mistake.how}</PopoverDescription>
					<code className="rounded-md bg-muted px-2.5 py-2 text-xs wrap-anywhere">{mistake.says}</code>
				</>
			)}
			<a className="link" href={`${docsPath("core", "errors")}#${mistake.code.toLowerCase()}`}>
				{mistake.code}, the rule that finds it
			</a>
		</>
	);
}

export default function Matrix({ audit = defaultAudit }: { audit?: typeof defaultAudit }) {
	const [over, setOver] = useState<{ row?: string; column?: string }>({});
	const button =
		"flex size-full min-h-14 items-center whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset data-popup-open:ring-2 data-popup-open:ring-current data-popup-open:ring-inset";
	return (
		<div>
			<ul className="mb-5 grid list-none gap-x-8 gap-y-2 p-0 text-sm sm:flex sm:flex-wrap">
				<li className="flex items-center gap-2">
					<span className="grid size-6 place-items-center rounded-full bg-miss-soft text-miss">
						<XIcon className="size-3.5" aria-hidden />
					</span>
					The mistake went live, with no warning
				</li>
				<li className="flex items-center gap-2">
					<span className="grid size-6 place-items-center rounded-full bg-url-soft text-url">
						<CheckIcon className="size-3.5" aria-hidden />
					</span>
					It did not happen
				</li>
				<li className="flex items-center gap-2">
					<span className="grid size-6 place-items-center rounded-full border border-dashed border-miss text-miss">
						<XIcon className="size-3.5" aria-hidden />
					</span>
					It went live, unless you prerender the site
				</li>
			</ul>
			<section
				className="relative overflow-x-auto rounded-2xl border bg-card shadow-lg shadow-black/5"
				// biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, and the keyboard has to reach it
				tabIndex={0}
				aria-label="What went live in each framework"
			>
				<table
					className="w-full min-w-[60rem] border-separate border-spacing-0 text-[0.92rem]"
					onPointerLeave={() => setOver({})}
				>
					<thead>
						<tr>
							<th
								scope="col"
								className="sticky left-0 z-1 w-36 border-r border-b bg-card px-4 text-left font-semibold sm:w-72"
							>
								The mistake
							</th>
							{audit.results.map((result) => (
								<th
									key={result.id}
									scope="col"
									className={cn(
										"w-24 border-b px-1 py-3.5 text-[0.8rem] font-medium text-muted-foreground transition-colors",
										over.column === result.id && "text-foreground",
									)}
								>
									<a
										className="grid justify-items-center gap-1.5 leading-tight hover:text-foreground"
										href={docsPath(result.id)}
									>
										<FrameworkIcon id={result.id as FrameworkId} className="size-5" />
										{result.name.replace(" Start", "")}
									</a>
								</th>
							))}
							<th
								scope="col"
								className="border-b border-l bg-primary/7 px-4 text-left font-semibold whitespace-nowrap text-primary"
							>
								With anyseo
							</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<tr key={row}>
								<th
									scope="row"
									className={cn(
										"sticky left-0 z-1 border-r border-b bg-card px-4 py-2 text-left font-medium transition-colors",
										over.row === row && "text-primary",
									)}
								>
									{MISTAKES[row].name}
								</th>
								{audit.results.map((result) => {
									const live = isLive(result, row);
									return (
										<td
											key={result.id}
											className="h-px border-b p-0"
											onPointerEnter={() => setOver({ row, column: result.id })}
										>
											<Primitive.Trigger
												handle={popover}
												payload={{ row, result }}
												className={cn(button, "group/cell justify-center hover:bg-muted")}
											>
												<span
													className={cn(
														"grid size-7 place-items-center rounded-full transition-transform duration-150 ease-(--ease-out) group-active/cell:scale-90",
														live ? "bg-miss-soft text-miss" : "bg-url-soft text-url",
														isHalf(result, row) && "border border-dashed border-miss bg-transparent",
													)}
												>
													{live ? (
														<XIcon className="size-4" aria-hidden />
													) : (
														<CheckIcon className="size-4" aria-hidden />
													)}
												</span>
												<span className="sr-only">{live ? "Goes live" : "Stopped"}</span>
											</Primitive.Trigger>
										</td>
									);
								})}
								<td
									className="h-px border-b border-l bg-primary/7 p-0 font-medium"
									onPointerEnter={() => setOver({ row })}
								>
									<Primitive.Trigger
										handle={popover}
										payload={{ row }}
										className={cn(button, "gap-2 px-4 text-left hover:bg-primary/7")}
									>
										<CheckIcon className="size-4 shrink-0 text-primary" aria-hidden />
										{MISTAKES[row].with}
									</Primitive.Trigger>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</section>
			<p className="note mt-4">Press any cell to see what happened.</p>
			<Primitive.Root handle={popover}>
				{({ payload }) => (
					<PopoverContent className="w-80 gap-3 p-4">{payload && <Detail {...payload} />}</PopoverContent>
				)}
			</Primitive.Root>
		</div>
	);
}
