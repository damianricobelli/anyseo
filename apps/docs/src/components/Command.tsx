import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const MANAGERS = {
	npm: { add: "npm install", dev: "npm install --save-dev", run: "npx" },
	pnpm: { add: "pnpm add", dev: "pnpm add --save-dev", run: "pnpm dlx" },
	yarn: { add: "yarn add", dev: "yarn add --dev", run: "yarn dlx" },
	bun: { add: "bun add", dev: "bun add --dev", run: "bunx" },
};
type Manager = keyof typeof MANAGERS;
const KEY = "manager";
const CHANGED = "manager:change";

/** A command in the reader's package manager, to copy. */
export default function Command({
	add,
	dev,
	run,
	small,
}: {
	add?: string;
	dev?: string;
	run?: string;
	small?: boolean;
}) {
	const [manager, setManager] = useState<Manager>("npm");
	const [copied, setCopied] = useState(false);
	useEffect(() => {
		const sync = () => {
			const saved = localStorage.getItem(KEY);
			if (saved && saved in MANAGERS) setManager(saved as Manager);
		};
		sync();
		window.addEventListener(CHANGED, sync);
		return () => window.removeEventListener(CHANGED, sync);
	}, []);
	const command = add
		? `${MANAGERS[manager].add} ${add}`
		: dev
			? `${MANAGERS[manager].dev} ${dev}`
			: `${MANAGERS[manager].run} ${run}`;
	const copy = async () => {
		await navigator.clipboard.writeText(command);
		setCopied(true);
		setTimeout(() => setCopied(false), 1500);
	};
	return (
		<div className={cn("overflow-hidden rounded-xl border bg-card", small && "w-full rounded-lg shadow-xs sm:w-72")}>
			{!small && (
				<ToggleGroup
					aria-label="Package manager"
					value={[manager]}
					onValueChange={([value]) => {
						if (!value) return;
						localStorage.setItem(KEY, value);
						window.dispatchEvent(new Event(CHANGED));
					}}
					spacing={1}
					className="w-full rounded-none border-b px-2 py-1.5"
				>
					{Object.keys(MANAGERS).map((name) => (
						<ToggleGroupItem
							key={name}
							value={name}
							size="sm"
							className="text-muted-foreground aria-pressed:text-foreground"
						>
							{name}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			)}
			<div className={cn("flex items-center gap-3 pr-2", small ? "h-11 pl-4" : "py-2 pl-4")}>
				{small && (
					<span aria-hidden className="text-sm text-muted-foreground select-none">
						$
					</span>
				)}
				<code className="min-w-0 flex-1 text-left overflow-x-auto text-[0.86rem] whitespace-nowrap">{command}</code>
				<Button variant="ghost" size="icon" onClick={copy} aria-label={copied ? "Copied" : "Copy the command"}>
					<span className="grid *:transition-[opacity,scale,filter] *:duration-200 *:ease-(--ease-out) *:[grid-area:1/1] motion-reduce:*:scale-100!">
						<CopyIcon className={cn(copied && "scale-75 opacity-0 blur-[2px]")} />
						<CheckIcon className={cn("text-url", !copied && "scale-75 opacity-0 blur-[2px]")} />
					</span>
				</Button>
			</div>
		</div>
	);
}
