import type { AppRoutes, ParamMap } from "./.next/types/routes";

declare module "@anyseo/next" {
	interface Register {
		routes: Pick<ParamMap, AppRoutes>;
	}
}
