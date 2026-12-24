import { app } from "../seo.server";

export const loader = ({ request }: { request: Request }) => app.fetch(request);
