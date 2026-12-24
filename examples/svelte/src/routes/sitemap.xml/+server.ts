import { app } from "#lib/server/seo.ts";

export const prerender = true;
export const trailingSlash = "never";
export const GET = ({ request }) => app.fetch(request);
