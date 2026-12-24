import { type ApplicationConfig, provideZonelessChangeDetection } from "@angular/core";
import { provideClientHydration } from "@angular/platform-browser";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { routes } from "./app.routes";

export const config: ApplicationConfig = {
	providers: [
		provideZonelessChangeDetection(),
		provideRouter([...routes], withComponentInputBinding()),
		provideClientHydration(),
	],
};
