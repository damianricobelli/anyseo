import { FileTextIcon, MoonIcon, SearchIcon, SunIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useFramework } from "@/lib/choice";
import { CORE } from "@/lib/versions";

interface Hit {
	url: string;
	meta: { title: string; where?: string };
	excerpt: string;
}
interface Pagefind {
	debouncedSearch(text: string, options: { filters: object }): Promise<{ results: { data(): Promise<Hit> }[] } | null>;
}
export interface Group {
	title: string;
	items: { href: string; title: string }[];
}

const setTheme = () => {
	const { dataset } = document.documentElement;
	dataset.theme = dataset.theme === "dark" ? "light" : "dark";
	localStorage.setItem("theme", dataset.theme);
};

export default function Search({ groups, scope }: { groups: Group[]; scope?: string }) {
	const [chosen] = useFramework();
	// The same page exists in every framework, so the results are those of one, and of the pages for any.
	const wanted = scope && scope !== CORE ? scope : chosen;
	const [open, setOpen] = useState(false);
	const [text, setText] = useState("");
	const [hits, setHits] = useState<Hit[]>([]);
	const [failed, setFailed] = useState(false);
	const engine = useRef<Promise<Pagefind>>(undefined);

	useEffect(() => {
		const press = (event: KeyboardEvent) => {
			const typing = (event.target as HTMLElement).closest("input, textarea, [contenteditable]");
			if ((event.key === "/" && !typing) || (event.key === "k" && (event.metaKey || event.ctrlKey))) {
				event.preventDefault();
				setOpen(true);
			}
		};
		document.addEventListener("keydown", press);
		return () => document.removeEventListener("keydown", press);
	}, []);
	useEffect(() => {
		if (!open || !text) return setHits([]);
		let current = true;
		(async () => {
			try {
				// Pagefind writes this file after the build, so `astro dev` has none.
				const path = "/pagefind/pagefind.js";
				engine.current ??= import(/* @vite-ignore */ path);
				const found = await (await engine.current).debouncedSearch(text, {
					filters: { docs: { any: [wanted, CORE] } },
				});
				if (!found) return;
				const next = await Promise.all(found.results.slice(0, 8).map((result) => result.data()));
				if (current) setHits(next);
			} catch {
				setFailed(true);
			}
		})();
		return () => {
			current = false;
		};
	}, [open, text, wanted]);
	const go = (href: string) => {
		setOpen(false);
		location.href = href;
	};

	return (
		<>
			<Button
				variant="outline"
				aria-label="Search the docs"
				className="h-9 gap-2 bg-card px-3 font-normal text-muted-foreground max-lg:w-9 max-lg:px-0 lg:w-52 lg:shadow-xs"
				onClick={() => setOpen(true)}
			>
				<SearchIcon /> <span className="flex-1 text-left max-lg:hidden">Search docs…</span>
				<kbd className="rounded-md border bg-muted px-1.5 font-sans text-[0.7rem] max-lg:hidden">⌘ K</kbd>
			</Button>
			<Button
				variant="ghost"
				size="icon"
				className="size-9 text-muted-foreground"
				onClick={setTheme}
				aria-label="Switch between light and dark"
			>
				<MoonIcon className="dark:hidden" />
				<SunIcon className="hidden dark:block" />
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent showCloseButton={false} className="top-[12vh] translate-y-0 gap-0 p-0 sm:max-w-xl">
					<DialogTitle className="sr-only">Search the docs</DialogTitle>
					<DialogDescription className="sr-only">Type to search, and move with the arrows.</DialogDescription>
					<Command shouldFilter={false} className="[&_[data-slot=input-group]]:h-11!">
						<CommandInput placeholder="Search the docs" value={text} onValueChange={setText} className="text-base" />
						<CommandList className="max-h-[60vh] pt-1">
							{text && (
								<CommandEmpty>
									{failed
										? "Search works in the built site: run pnpm build and pnpm preview."
										: `Nothing found for “${text}”.`}
								</CommandEmpty>
							)}
							{hits.length > 0 && (
								<CommandGroup heading="Results">
									{hits.map((hit) => (
										<CommandItem
											key={hit.url}
											value={hit.url}
											onSelect={() => go(hit.url)}
											className="items-start py-2.5"
										>
											<FileTextIcon className="mt-0.5" />
											<span className="grid min-w-0">
												<b className="font-semibold">
													{hit.meta.title}
													<span className="ms-2 text-xs font-normal text-muted-foreground">{hit.meta.where}</span>
												</b>
												<span
													className="line-clamp-2 text-muted-foreground"
													// biome-ignore lint/security/noDangerouslySetInnerHtml: our own pages, already escaped by Pagefind
													dangerouslySetInnerHTML={{ __html: hit.excerpt }}
												/>
											</span>
										</CommandItem>
									))}
								</CommandGroup>
							)}
							{!text &&
								groups.map((group) => (
									<CommandGroup key={group.title} heading={group.title}>
										{group.items.map((item) => (
											<CommandItem key={item.href} value={item.href} onSelect={() => go(item.href)}>
												<FileTextIcon /> {item.title}
											</CommandItem>
										))}
									</CommandGroup>
								))}
						</CommandList>
					</Command>
				</DialogContent>
			</Dialog>
		</>
	);
}
