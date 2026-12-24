import type { ReactNode } from "react";
import { Stack } from "@/components/Stack";
import { FrameworkTabs, Tabs, TabsContent } from "@/components/Tabs";
import { useFramework } from "@/lib/choice";
import { FRAMEWORKS } from "@/lib/frameworks";

/** The page's code in the reader's framework. */
export default function Choice({ children, ...code }: { children?: ReactNode } & Partial<Record<string, ReactNode>>) {
	const [id, choose] = useFramework();
	return (
		<Tabs value={id} onValueChange={(value) => choose(String(value))} className="gap-3">
			<FrameworkTabs value={id} />
			<TabsContent value={id} className="min-w-0 overflow-hidden rounded-xl border bg-card">
				<Stack
					active={id}
					className="[&_.expressive-code_pre]:rounded-none! [&_.expressive-code_pre]:border-0!"
					items={FRAMEWORKS.map((item) => ({
						id: item.id,
						content: (
							<>
								<p className="flex justify-between gap-4 border-b px-4 py-2 text-muted-foreground">
									<code className="truncate">{item.page.file}</code>
									<a className="link shrink-0" href={`/docs/frameworks/${item.id}/`}>
										{item.name} guide
									</a>
								</p>
								{code[item.id === "react-router" ? "reactRouter" : item.id]}
							</>
						),
					}))}
				/>
			</TabsContent>
		</Tabs>
	);
}
