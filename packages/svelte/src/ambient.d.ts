// SvelteKit generates this module in each project. This one only builds the package.
declare module "$app/types" {
	export type PageRouteId = `/${string}`;
	export type RouteParams<K extends PageRouteId> = K extends string ? Record<string, string> : never;
}
