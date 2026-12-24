import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Flash } from "@/components/Flash";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Live, Window } from "@/components/Window";
import { CHANGES, type ReleaseChange, type Row, release } from "@/lib/release";
import { cn } from "@/lib/utils";

const ALL = Object.keys(CHANGES) as ReleaseChange[];
const STATES: Record<Row["state"], { name: string; look: string }> = {
	same: { name: "Same", look: "bg-muted text-muted-foreground" },
	changed: { name: "Text changed", look: "bg-primary/10 text-primary" },
	new: { name: "New", look: "bg-primary/10 text-primary" },
	moved: { name: "Moved", look: "bg-url-soft text-url" },
	warning: { name: "Warning", look: "bg-amber-500/15 text-amber-800 dark:text-amber-300" },
	error: { name: "Lost", look: "bg-miss-soft text-miss" },
};

function Says({ row }: { row: Row }) {
	if (row.issue)
		return (
			<>
				<b className="block font-medium text-foreground">{row.issue.message}</b>
				{row.issue.fix}
			</>
		);
	if (row.state === "changed")
		return (
			<>
				<s>{row.before}</s> <span className="text-foreground">{row.after}</span>
			</>
		);
	if (row.state === "moved") return <>Redirects to {row.after}, so it keeps its place.</>;
	return <>{row.state === "new" ? "It was not in the live site." : "As it is today."}</>;
}

/** `anyseo diff`, on a site of four pages. */
export default function Release() {
	const [changes, setChanges] = useState<ReadonlySet<ReleaseChange>>(new Set<ReleaseChange>(["rename", "title"]));
	const result = useMemo(() => release(changes), [changes]);
	const toggle = (change: ReleaseChange, on: boolean) => {
		const next = new Set(changes);
		if (on) next.add(change);
		else next.delete(change);
		if (change === "rename" && !on) next.delete("redirect");
		setChanges(next);
	};
	return (
		<Window title="anyseo diff https://acme.com" aside={<Live />}>
			<div className="grid @3xl:grid-cols-[21rem_minmax(0,1fr)]">
				<div className="p-5">
					<h3 className="text-base">Your next release</h3>
					<ul className="mt-2">
						{ALL.map((change) => {
							const off = change === "redirect" && !changes.has("rename");
							return (
								<li key={change} className="border-b last:border-0">
									<Label
										className={cn(
											"min-h-14 cursor-pointer justify-between gap-3 py-2 text-sm leading-snug font-normal",
											change === "redirect" && "pl-4",
											off && "cursor-default text-muted-foreground",
										)}
									>
										{CHANGES[change]}
										<Switch checked={changes.has(change)} disabled={off} onCheckedChange={(on) => toggle(change, on)} />
									</Label>
								</li>
							);
						})}
					</ul>
				</div>
				<div className="flex min-w-0 flex-col border-t bg-background @3xl:border-t-0 @3xl:border-l">
					<ul className="min-h-92 flex-1">
						{result.rows.map((row) => (
							<li
								key={row.path}
								className="grid gap-x-4 gap-y-1.5 border-b px-5 py-3.5 text-sm @xl:grid-cols-[6.5rem_7rem_minmax(0,1fr)]"
							>
								<code className="text-[0.8rem] leading-6">{row.path}</code>
								<span>
									<Flash
										value={STATES[row.state].name}
										className={cn(
											"inline-block rounded-full px-2.5 text-xs leading-6 font-medium whitespace-nowrap",
											STATES[row.state].look,
										)}
									/>
								</span>
								<p className="leading-normal text-muted-foreground wrap-anywhere">
									<Says row={row} />
								</p>
							</li>
						))}
					</ul>
					<p
						role="status"
						className={cn(
							"flex min-h-14 items-center gap-2.5 px-5 py-3 text-sm",
							result.ok ? "bg-url-soft text-url" : "bg-miss-soft text-miss",
						)}
					>
						{result.ok ? (
							<CircleCheckIcon className="size-4 shrink-0" aria-hidden />
						) : (
							<CircleAlertIcon className="size-4 shrink-0" aria-hidden />
						)}
						<span>
							<b className="font-semibold">
								{result.ok
									? "Safe to publish."
									: `Search would lose ${result.errors} ${result.errors === 1 ? "page" : "pages"}.`}
							</b>{" "}
							{result.ok ? "It exits with 0." : "It exits with 1, so your CI stops here."}
						</span>
					</p>
				</div>
			</div>
		</Window>
	);
}
