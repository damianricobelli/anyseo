import { MenuIcon } from "lucide-react";
import type { Group } from "@/components/Search";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/** The docs menu on a phone. */
export default function Menu({ groups, current }: { groups: Group[]; current: string }) {
	return (
		<Sheet>
			<SheetTrigger render={<Button variant="outline" className="h-10 w-full justify-start gap-3 px-3 text-base" />}>
				<MenuIcon /> All the docs
			</SheetTrigger>
			<SheetContent side="left" className="overflow-y-auto p-5">
				<SheetTitle>Docs</SheetTitle>
				<nav aria-label="Docs" className="menu text-base">
					{groups.map((group) => (
						<section key={group.title}>
							<h2>{group.title}</h2>
							<ul>
								{group.items.map((item) => (
									<li key={item.href}>
										<a href={item.href} aria-current={item.href === current ? "page" : undefined}>
											{item.title}
										</a>
									</li>
								))}
							</ul>
						</section>
					))}
				</nav>
			</SheetContent>
		</Sheet>
	);
}
