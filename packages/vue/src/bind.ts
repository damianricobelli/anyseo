// Kept apart from Unhead's own `useHead`, so another one, like Nuxt's, brings nothing extra.
import { type AnyPage, createSite, type Resolved, resolveOr, type Site, type SiteConfig } from "@anyseo/core";
import type { Native } from "./index";

export function toUnhead(head: Resolved) {
	const meta: Record<string, string>[] = [];
	const link: { rel: string; href: string; hreflang?: string }[] = [];
	const script: { type: string; innerHTML: string }[] = [];
	for (const tag of head.tags) {
		if (tag.tag === "meta") meta.push(tag.attrs);
		else if (tag.tag === "link") link.push(tag.attrs);
		else if (tag.tag === "jsonld") script.push({ type: "application/ld+json", innerHTML: JSON.stringify(tag.json) });
	}
	return {
		title: head.title,
		// The site already applied its template: another one, like Nuxt SEO's, would repeat the name.
		titleTemplate: null,
		meta,
		link,
		script,
		// Unhead merges attributes and the last one wins, so `low` is what beats Nuxt SEO's fixed language.
		...(head.locale && { htmlAttrs: { lang: head.locale, tagPriority: "low" as const } }),
	};
}

/** For binding authors: the same site over another `useHead`. */
export const bind =
	<R>(use: (input: any) => unknown) =>
	<const L extends string = never>(config: SiteConfig<L>): Site<R, L, Native> =>
		createSite<R, L, Native>(config, (page: AnyPage) => ({
			useSeo: (source: () => object = () => ({})) => {
				let last: ReturnType<typeof toUnhead> | undefined;
				use(() => {
					try {
						last = toUnhead(resolveOr(page, source(), config.name));
					} catch (error) {
						// On the way out the route already has the next page's parameters: this one's head stays as it was.
						if (!last || !String(error).includes("SEO101")) throw error;
					}
					return last;
				});
			},
		}));
