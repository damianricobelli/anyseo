import type { RoutesOf } from "@anyseo/angular";
import type { routes } from "./app/app.routes";

declare module "@anyseo/angular" {
	interface Register {
		routes: RoutesOf<typeof routes>;
	}
}
