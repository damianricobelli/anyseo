// Diagnostics. Warnings sit behind `development()` at every call site, so
// bundlers drop the checks and their messages from production builds.

declare const process: { env: { NODE_ENV?: string } };

export const DOCS = "https://anyseo.vercel.app/docs/v0/core/errors/";

/** Stable, searchable codes thrown or logged by the library. Codes below 100 belong to `anyseo check`. */
export type Code =
	| "SEO101" // a route parameter is missing
	| "SEO102" // a page needs data and its route has no loader
	| "SEO103" // a listed page is blocked by robots.txt
	| "SEO104" // a dynamic page has no .list()
	| "SEO105" // a listed entry needs data to know whether it is indexable
	| "SEO106" // the site URL is not absolute
	| "SEO107" // alternates leave a language out
	| "SEO108"; // lastmod is not a date

export function development(): boolean {
	try {
		return process.env.NODE_ENV !== "production";
	} catch {
		return false;
	}
}

const text = (code: Code, message: string) => `[anyseo] ${code}: ${message}\n${DOCS}#${code.toLowerCase()}`;
const seen = new Set<string>();

export function warn(code: Code, message: string) {
	if (seen.has(message)) return;
	seen.add(message);
	// biome-ignore lint/suspicious/noConsole: development-only diagnostics.
	console.warn(text(code, message));
}

export function fail(code: Code, message: string): never {
	throw new Error(text(code, message));
}
