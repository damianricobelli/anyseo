import { app } from "../../seo.server";

export const dynamic = "force-static";
export const GET = () => app.fetch("/sitemap.xml");
