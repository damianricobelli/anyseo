import { useSyncExternalStore } from "react";
import { FRAMEWORKS, type FrameworkId } from "./frameworks";
import { idOf, LATEST } from "./versions";

const KEY = "framework";
const CHANGED = "framework:change";
export const FRAMEWORK_CHANGED = CHANGED;
const known = (id: string | null): id is FrameworkId => FRAMEWORKS.some((item) => item.id === id);

/** The one the reader chose, if any. */
export const savedFramework = (): FrameworkId | undefined => {
	const saved = localStorage.getItem(KEY);
	return known(saved) ? saved : undefined;
};
export const docsPath = (id: string, page?: string) => `/docs/${idOf(LATEST, id, page || undefined)}/`;
const read = (): FrameworkId => savedFramework() ?? "next";
const subscribe = (notify: () => void) => {
	window.addEventListener(CHANGED, notify);
	window.addEventListener("storage", notify);
	return () => {
		window.removeEventListener(CHANGED, notify);
		window.removeEventListener("storage", notify);
	};
};

/** The reader's framework. It is kept, and every block of the site follows it. */
export function useFramework() {
	const id = useSyncExternalStore(subscribe, read, () => "next" as const);
	const choose = (value: string) => {
		if (!known(value)) return;
		localStorage.setItem(KEY, value);
		window.dispatchEvent(new Event(CHANGED));
	};
	return [id, choose] as const;
}
