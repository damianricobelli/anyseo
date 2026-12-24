import { defineSite, toHtml } from "@anyseo/core";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { Code } from "@/components/Code";
import { Lines } from "@/components/Flash";
import { FrameworkIcon } from "@/components/FrameworkIcon";
import { FrameworkTabs, Tabs, TabsContent } from "@/components/Tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Window } from "@/components/Window";
import { useFramework } from "@/lib/choice";
import { FRAMEWORKS } from "@/lib/frameworks";
import { LOADERS } from "@/lib/loaders";
import type { Post } from "@/lib/post";
import { cn } from "@/lib/utils";

const site = defineSite({ url: "https://acme.com", name: "Acme", title: (page) => `${page} · Acme` });
const blogPost = site.page("/blog/[slug]", {
	meta: ({ post }: { post: { title: string; excerpt: string } }) => ({
		title: post.title || "Untitled",
		description: post.excerpt || "No excerpt",
	}),
});
const definition = (route: string) => [
	`export const blogPost = site.page("${route}", {`,
	"  meta: ({ post }: { post: Post }) => ({",
	"    title: post.title,",
	"    description: post.excerpt,",
	"  }),",
	"});",
];

function Step({
	number,
	title,
	children,
	className,
}: {
	number: number;
	title: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section className={cn("min-w-0", className)}>
			<h3 className="mb-3 flex min-h-6 items-center gap-2.5 text-[0.95rem] tracking-[-0.01em]">
				<span
					aria-hidden
					className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
				>
					{number}
				</span>
				{title}
			</h3>
			{children}
		</section>
	);
}

/** Where each framework reads its data, and the one line that takes it to the head. */
export default function Loaders({ initial }: { initial: Post }) {
	const [id, choose] = useFramework();
	const loader = LOADERS[id];
	const name = FRAMEWORKS.find((item) => item.id === id)?.name;
	const [title, setTitle] = useState(initial.title);
	const [wrong, setWrong] = useState(false);
	const head = useMemo(() => {
		const post = { title, excerpt: initial.excerpt };
		return toHtml(blogPost.resolve({ params: { slug: "hello" }, data: { post } }))
			.split("\n")
			.filter((line) => !/"(twitter:|og:(type|url|site_name|locale))/.test(line))
			.join("\n");
	}, [title, initial.excerpt]);
	const rows = loader.code.map((line) => {
		if (typeof line === "string") return { text: line };
		const [part, text] = line;
		// The key that carries the post is renamed where each framework writes it.
		const renamed = wrong
			? text.replace(/\bpost: |(?<!props: )\{ post \}/, (key) =>
					key === "{ post }" ? "{ article: post }" : "article: ",
				)
			: text;
		return { text: renamed, part, wrong: renamed !== text };
	});

	return (
		<Tabs value={id} onValueChange={(value) => choose(String(value))} className="gap-5 text-base">
			<FrameworkTabs value={id} />
			<TabsContent value={id} className="grid gap-x-6 gap-y-8 text-base lg:grid-cols-2">
				<Step number={1} title="Your page loads its data, as always">
					<Window
						title={
							<span className="flex items-center gap-2">
								<FrameworkIcon id={id} className="size-3.5" />
								<span className="truncate">{loader.file}</span>
							</span>
						}
					>
						<div className="flex h-11 items-center gap-5 overflow-x-auto border-b px-4 text-xs whitespace-nowrap text-muted-foreground [scrollbar-width:none]">
							<span className="flex items-center gap-2">
								<i aria-hidden className="h-3.5 w-1 rounded-full bg-amber-500" />
								The data: <code className="text-foreground">{loader.source}</code>
							</span>
							<span className="flex items-center gap-2">
								<i aria-hidden className="h-3.5 w-1 rounded-full bg-primary" />
								anyseo: <code className="text-foreground">{loader.target}</code>
							</span>
						</div>
						<Code rows={rows} label={loader.file} className="h-79 lg:h-104" />
						<p className="flex min-h-20 flex-wrap content-center items-center gap-x-2 border-t px-4 py-2.5 text-sm leading-snug text-muted-foreground">
							{loader.note}
							<a className="link" href={loader.docs}>
								In {name}&rsquo;s docs
							</a>
						</p>
						<div
							className={cn(
								"flex min-h-18 items-center gap-2.5 border-t px-4 py-2.5 text-[0.82rem] leading-snug",
								wrong ? "bg-miss-soft text-miss" : "bg-url-soft text-url",
							)}
							role="status"
						>
							{wrong ? (
								<CircleAlertIcon className="size-4 shrink-0" />
							) : (
								<CircleCheckIcon className="size-4 shrink-0" />
							)}
							<span>
								<b className="font-semibold">{wrong ? "Does not compile." : "It compiles."}</b>{" "}
								{wrong
									? "The page gives { article: Post } and its SEO reads { post: Post }."
									: "The data is the shape that the definition asks for."}
							</span>
						</div>
					</Window>
				</Step>

				<div className="grid min-w-0 content-start gap-y-8">
					<Step number={2} title="One definition says what to do with it">
						<Window title="seo.ts">
							<Code rows={definition(loader.route)} label="The definition of the post" />
						</Window>
					</Step>
					<Step number={3} title="The post is in the head">
						<Window title="acme.com/blog/hello">
							<div className="grid gap-3 border-b p-4">
								<Label className="grid gap-1.5">
									The post&rsquo;s title, in your database
									<Input
										value={title}
										onChange={(event) => setTitle(event.target.value)}
										autoComplete="off"
										className="h-9"
									/>
								</Label>
								<Label className="min-h-8 cursor-pointer gap-2 text-[0.82rem] font-normal">
									<Switch checked={wrong} onCheckedChange={setWrong} />
									Return the wrong data
								</Label>
							</div>
							<div className={cn("h-39 overflow-y-auto transition-opacity duration-200", wrong && "opacity-45")}>
								<Lines text={head} label="The post's head" />
							</div>
						</Window>
					</Step>
				</div>
			</TabsContent>
		</Tabs>
	);
}
