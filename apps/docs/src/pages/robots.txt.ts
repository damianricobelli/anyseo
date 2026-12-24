import type { APIRoute } from "astro";
import { app } from "../seo.server";

export const GET: APIRoute = ({ request }) => app.fetch(request);
