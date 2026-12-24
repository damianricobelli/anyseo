import type { Routes } from "@angular/router";
import type { RoutesOf } from "../index";

class Page {}
const routes = [
	{ path: "", component: Page },
	{ path: "old", redirectTo: "about" },
	{
		path: "blog",
		children: [
			{ path: "", component: Page },
			{ path: ":slug", component: Page, children: [{ path: "edit/:part", component: Page }] },
		],
	},
	{ path: "shop", loadChildren: () => Promise.resolve([]) },
	{ path: "**", component: Page },
] as const satisfies Routes;

type Same<A, B> = [A, B] extends [B, A] ? true : false;
export const paths: Same<keyof RoutesOf<typeof routes>, "/" | "/blog" | "/blog/:slug/edit/:part"> = true;
export const params: RoutesOf<typeof routes>["/blog/:slug/edit/:part"] = { slug: "a", part: "b" };
