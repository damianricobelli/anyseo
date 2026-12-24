/** The newest first. For a new major: copy `content/<latest>` to `content/<new>` and add it here. */
export const VERSIONS = ["v0"] as const;
export const LATEST = VERSIONS[0];
/** Where the pages that belong to no framework live: `/docs/v0/core/…`. */
export const CORE = "core";

/** What a page of the docs is, from its address: `v0/nuxt/pages`. */
export const parse = (id: string) => {
	const [version = LATEST, scope = CORE, ...rest] = id.split("/");
	return { version, scope, page: rest.join("/") || "index" };
};
export const idOf = (version: string, scope: string, page = "index") =>
	[version, scope, ...(page === "index" ? [] : [page])].join("/");
