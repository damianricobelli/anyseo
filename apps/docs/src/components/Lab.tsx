import { RotateCwIcon } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Flash } from "@/components/Flash";
import { Stack } from "@/components/Stack";
import { FrameworkTabs, Tabs, TabsContent } from "@/components/Tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Live } from "@/components/Window";
import { FRAMEWORKS, type FrameworkId } from "@/lib/frameworks";
import { POST, type Post } from "@/lib/post";
import { cn } from "@/lib/utils";

const SHOWN =
	'title, meta[name="description"], meta[name="robots"], link[rel="canonical"], link[hreflang], meta[property="og:title"], meta[property="og:type"]';
// The examples have no design of their own, so that their code stays about SEO.
const LOOK =
	"body{font:16px/1.6 system-ui;margin:0;padding:20px 24px;color:#131a36}nav{display:flex;flex-wrap:wrap;gap:4px 14px;padding-bottom:14px;border-bottom:1px solid #d8dcea}nav a{color:#2436e8}h1{font-size:28px;line-height:1.2;margin:22px 0 8px}";
type Window2 = Window & typeof globalThis;

/** An app of each framework in its own frame. What it says of itself is read from the frame, not from here. */
export default function Lab({
	only,
	initial = POST,
	children,
	...code
}: { only?: FrameworkId; initial?: Post; children?: ReactNode } & Record<string, unknown>) {
	const [id, setId] = useState<FrameworkId>(only ?? "vue");
	const [post, setPost] = useState(initial);
	const [tags, setTags] = useState<[string, string][]>([]);
	const [path, setPath] = useState("");
	const [near, setNear] = useState(false);
	const box = useRef<HTMLDivElement>(null);
	const frame = useRef<HTMLIFrameElement>(null);
	const watch = useRef<MutationObserver>(undefined);
	const framework = FRAMEWORKS.find((item) => item.id === id) ?? FRAMEWORKS[0];

	const read = useCallback(() => {
		const inside = frame.current?.contentDocument;
		if (!inside || inside.URL === "about:blank") return;
		setPath(inside.location.pathname.replace(/^\/live\/[^/]+/, "").replace(/(.)\/$/, "$1") || "/");
		setTags(
			[...inside.querySelectorAll(`:is(head, body) > :is(${SHOWN})`)].map((tag) => {
				const get = (name: string) => tag.getAttribute(name) ?? "";
				if (tag.localName === "title") return ["title", tag.textContent ?? ""];
				if (tag.localName === "link")
					return [get("hreflang") ? `hreflang ${get("hreflang")}` : "canonical", get("href")];
				return [get("name") || get("property"), get("content")];
			}),
		);
	}, []);
	const latest = useRef(initial);
	latest.current = post;
	const send = useCallback((next: Post) => {
		const inside = frame.current?.contentWindow as Window2 | null | undefined;
		inside?.dispatchEvent(new inside.CustomEvent("example:edit", { detail: { slug: "hello", ...next } }));
	}, []);
	const loaded = useCallback(() => {
		const inside = frame.current?.contentWindow as Window2 | null | undefined;
		if (!inside || inside.location.href === "about:blank") return;
		const sheet = new inside.CSSStyleSheet();
		sheet.replaceSync(LOOK);
		inside.document.adoptedStyleSheets = [sheet];
		watch.current?.disconnect();
		watch.current = new MutationObserver(read);
		watch.current.observe(inside.document.documentElement, {
			childList: true,
			subtree: true,
			characterData: true,
			attributes: true,
		});
		read();
		// A page opened from a link starts with the example's own post, not with the one being edited.
		const { current } = latest;
		if (current !== POST) send(current);
	}, [read, send]);
	// Nothing loads until the reader gets close.
	useEffect(() => {
		const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), {
			rootMargin: "300px",
		});
		if (box.current) observer.observe(box.current);
		return () => {
			observer.disconnect();
			watch.current?.disconnect();
		};
	}, []);
	const edit = (change: Partial<Post>) => {
		const next = { ...post, ...change };
		setPost(next);
		send(next);
	};
	const source = `/live/${id}/blog/hello/`;
	const reset = () => {
		setPost(initial);
		if (frame.current) frame.current.src = source;
	};

	return (
		<Tabs
			ref={box}
			value={id}
			onValueChange={(value) => {
				setId(value as FrameworkId);
				setPost(initial);
				setTags([]);
			}}
			className="@container gap-4 text-base"
			data-pagefind-ignore
		>
			{!only && <FrameworkTabs value={id} />}
			<div className="overflow-hidden rounded-2xl border bg-card shadow-lg shadow-black/5">
				<TabsContent value={id} className={cn("grid min-w-0 text-base", !only && "@4xl:grid-cols-[17rem_1fr_22rem]")}>
					<div className="grid content-start gap-4 p-5">
						<Label className="grid gap-1.5">
							Title
							<Input
								value={post.title}
								disabled={!framework.live}
								onChange={(event) => edit({ title: event.target.value })}
								autoComplete="off"
							/>
						</Label>
						<Label className="grid gap-1.5">
							Excerpt
							<Textarea
								rows={2}
								className="max-h-40"
								value={post.excerpt}
								disabled={!framework.live}
								onChange={(event) => edit({ excerpt: event.target.value })}
							/>
						</Label>
						<Label className="cursor-pointer gap-2.5">
							<Switch checked={post.draft} disabled={!framework.live} onCheckedChange={(draft) => edit({ draft })} /> It
							is a draft
						</Label>
						{!framework.live && (
							<p className="note">
								{framework.name} writes its head on the server, so there is nothing to edit here. You see the HTML it
								built, and its links work.
							</p>
						)}
					</div>
					<div className={cn("flex min-w-0 flex-col border-t", !only && "@4xl:border-x @4xl:border-t-0")}>
						<div className="flex items-center gap-2 border-b bg-muted px-3 py-1.5">
							<code className="min-w-0 flex-1 truncate rounded-md bg-card px-3 py-1 text-[0.8rem]">
								acme.com{path || "/blog/hello"}
							</code>
							<Button variant="ghost" size="icon-sm" aria-label="Start again" onClick={reset}>
								<RotateCwIcon />
							</Button>
						</div>
						<iframe
							key={id}
							ref={frame}
							onLoad={loaded}
							src={near ? source : undefined}
							title={`The ${framework.name} example, running`}
							className="h-64 w-full bg-white scheme-light @4xl:h-auto @4xl:min-h-72 @4xl:flex-1"
						/>
					</div>
					<div className={cn("h-88 min-w-0 overflow-y-auto border-t p-5", !only && "@4xl:h-104 @4xl:border-t-0")}>
						<p className="flex justify-between text-sm font-semibold">
							What the frame says of itself <Live />
						</p>
						<dl className="mt-3 grid gap-2.5 font-mono text-[0.8rem] leading-normal" aria-live="polite">
							{tags.map(([name, value], index) => (
								<div key={`${index}${name}`} className={cn(name === "robots" && "text-miss")}>
									<dt className="text-muted-foreground">{name}</dt>
									<Flash as="dd" value={value} className="w-fit wrap-anywhere" />
								</div>
							))}
						</dl>
					</div>
				</TabsContent>
				{!only && (
					// All of them stay in the page: Astro's slots do not change once drawn, and the space is that of the longest.
					<Stack
						active={id}
						className="border-t [&_.expressive-code_pre]:rounded-none! [&_.expressive-code_pre]:border-0!"
						items={FRAMEWORKS.map((item) => ({
							id: item.id,
							content: (
								<>
									<p className="truncate border-b px-5 py-2 font-mono text-[0.8rem] text-muted-foreground">
										{item.page.file}
									</p>
									{code[item.id === "react-router" ? "reactRouter" : item.id] as ReactNode}
								</>
							),
						}))}
					/>
				)}
			</div>
		</Tabs>
	);
}
