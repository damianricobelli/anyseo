import { siAngular, siAstro, siNextdotjs, siNuxt, siReactrouter, siSvelte, siTanstack, siVuedotjs } from "simple-icons";
import type { FrameworkId } from "@/lib/frameworks";
import { cn } from "@/lib/utils";

/** The brand's own color where it reads on both themes, and a darker or lighter shade where it does not. */
const LOGOS: Record<FrameworkId, { path: string; color: string }> = {
	next: { path: siNextdotjs.path, color: "text-foreground" },
	nuxt: { path: siNuxt.path, color: "text-[#00a862] dark:text-[#00dc82]" },
	tanstack: { path: siTanstack.path, color: "text-[#b45309] dark:text-[#ece8d1]" },
	"react-router": { path: siReactrouter.path, color: "text-[#ca4245] dark:text-[#f0686b]" },
	svelte: { path: siSvelte.path, color: "text-[#ff3e00]" },
	astro: { path: siAstro.path, color: "text-[#bc52ee]" },
	angular: { path: siAngular.path, color: "text-[#c3002f] dark:text-[#ff5c7f]" },
	vue: { path: siVuedotjs.path, color: "text-[#2f9e6b] dark:text-[#4fc08d]" },
};

export function FrameworkIcon({ id, className }: { id: FrameworkId; className?: string }) {
	return (
		<svg
			aria-hidden
			viewBox="0 0 24 24"
			fill="currentColor"
			className={cn("size-4 shrink-0", LOGOS[id].color, className)}
		>
			<path d={LOGOS[id].path} />
		</svg>
	);
}
