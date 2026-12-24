import { defineSite } from "@anyseo/next";

export const site = defineSite({ url: "https://acme.com", name: "Acme", trailingSlash: true });

export const home = site.page("/", {
	meta: { title: "Acme: chairs that last", description: "Chairs made to be repaired, not replaced." },
});
export const about = site.page("/about", { meta: { title: "About", description: "Who makes the chairs, and where." } });
export const admin = site.page("/admin", { meta: { index: false, title: "Admin" } });
