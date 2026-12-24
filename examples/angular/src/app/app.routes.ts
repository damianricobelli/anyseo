import type { Routes } from "@angular/router";
import { About, Chair, Guide, Home } from "./pages";

export const routes = [
	{ path: "", component: Home },
	{ path: "about", component: About },
	{ path: "chair", component: Chair },
	{ path: ":locale/guide", component: Guide },
	{ path: "blog/:slug", loadComponent: () => import("./post").then((module) => module.Post) },
] as const satisfies Routes;
