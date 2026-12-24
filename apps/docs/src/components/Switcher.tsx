import { CheckIcon, ChevronsUpDownIcon, HistoryIcon, SparklesIcon, TerminalIcon } from "lucide-react";
import type { ReactNode } from "react";
import { FrameworkIcon } from "@/components/FrameworkIcon";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FRAMEWORKS } from "@/lib/frameworks";
import { cn } from "@/lib/utils";

export interface Option {
	id: string;
	title: string;
	note: string;
	href: string;
	active: boolean;
}
const ScopeIcon = ({ id }: { id: string }) => {
	const framework = FRAMEWORKS.find((item) => item.id === id);
	return framework ? <FrameworkIcon id={framework.id} /> : <TerminalIcon aria-hidden className="size-4 shrink-0" />;
};

/** Two questions, two controls: which framework, and which version of its docs. */
export default function Switcher({ frameworks, versions }: { frameworks: Option[]; versions: Option[] }) {
	return (
		<div className="flex gap-2">
			<Choose label="Framework" options={frameworks} className="flex-1" icon={(id) => <ScopeIcon id={id} />} />
			<Choose
				label="Version"
				options={versions}
				icon={(id) =>
					id === versions[0]?.id ? (
						<SparklesIcon aria-hidden className="size-4 shrink-0 text-primary" />
					) : (
						<HistoryIcon aria-hidden className="size-4 shrink-0" />
					)
				}
			/>
		</div>
	);
}

function Choose({
	label,
	options,
	icon,
	className,
}: {
	label: string;
	options: Option[];
	icon: (id: string) => ReactNode;
	className?: string;
}) {
	const active = options.find((option) => option.active) ?? options[0];
	if (!active) return null;
	const box = cn(
		"flex h-9 min-w-0 items-center gap-2 rounded-lg border bg-card px-2.5 text-sm font-medium pointer-coarse:h-11",
		className,
	);
	// With one option there is nothing to open: it only says which one it is.
	if (options.length < 2)
		return (
			<span className={cn(box, "bg-muted/50 text-muted-foreground")}>
				<span className="sr-only">{label}: </span>
				{icon(active.id)}
				{active.title}
			</span>
		);
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label={`${label}: ${active.title}`}
				className={cn(box, "outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring")}
			>
				{icon(active.id)}
				<span className="truncate">{active.title}</span>
				<ChevronsUpDownIcon aria-hidden className="ms-auto size-3.5 shrink-0 text-muted-foreground" />
			</DropdownMenuTrigger>
			<DropdownMenuContent className="w-auto min-w-(--anchor-width)">
				{options.map((option) => (
					<DropdownMenuItem
						key={option.id}
						className="gap-2.5 py-1.5"
						render={<a href={option.href} aria-current={option.active ? "page" : undefined} />}
					>
						{icon(option.id)}
						<span className="grid">
							<span className="font-medium">{option.title}</span>
							<span className="text-xs text-muted-foreground">{option.note}</span>
						</span>
						<CheckIcon aria-hidden className={cn("ms-auto size-3.5", !option.active && "invisible")} />
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
