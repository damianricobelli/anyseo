import { Component, DOCUMENT, inject, provideZonelessChangeDetection } from "@angular/core";
import { Meta, provideClientHydration } from "@angular/platform-browser";
import { ActivatedRoute, provideRouter, RouterOutlet, type Routes } from "@angular/router";

@Component({
	selector: "app-root",
	imports: [RouterOutlet],
	template: `<nav><a href="/about">About</a> <a href="/chair">Chair</a> <a href="/en/guide">Guide</a> <a href="/es/guide">Guía</a> <a href="/blog/hello">Hello</a> <a href="/blog/secret">Draft</a></nav><router-outlet />`,
})
export class App {}

function append(tag: string, attributes: Record<string, string>, text = "") {
	const document = inject(DOCUMENT);
	const element = document.createElement(tag);
	for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
	element.textContent = text;
	document.head.appendChild(element);
}

@Component({ template: "<h1>Home</h1>" })
export class Home {
	constructor() {
		inject(Meta).updateTag({ name: "description", content: "Chairs that last." });
	}
}

@Component({ template: "<h1>About</h1>" })
export class About {}

@Component({ template: "<h1>The chair</h1>" })
export class Chair {
	constructor() {
		inject(Meta).updateTag({ name: "description", content: "One chair, made well." });
		append(
			"script",
			{ type: "application/ld+json" },
			JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: "The chair" }),
		);
	}
}

@Component({ template: "<h1>Guide</h1>" })
export class Guide {
	constructor() {
		const en = inject(ActivatedRoute).snapshot.params["locale"] === "en";
		inject(Meta).updateTag({ name: "description", content: en ? "Look after your chair." : "Cuida tu silla." });
		if (en) append("link", { rel: "alternate", hreflang: "es", href: "https://acme.com/es/guide" });
	}
}

@Component({ template: "<h1>Post</h1>" })
export class Post {
	constructor() {
		const meta = inject(Meta);
		const slug = inject(ActivatedRoute).snapshot.params["slug"];
		meta.updateTag({ name: "description", content: `About ${slug}` });
		if (slug === "secret") meta.updateTag({ name: "robots", content: "noindex" });
	}
}

export const routes: Routes = [
	{ path: "", component: Home, title: "Home" },
	{ path: "about", component: About },
	{ path: "chair", component: Chair, title: "The chair" },
	{ path: ":locale/guide", component: Guide, title: (route) => (route.params["locale"] === "en" ? "Guide" : "Guía") },
	{ path: "blog/:slug", component: Post, title: (route) => route.params["slug"] },
	{ path: "old", redirectTo: "about" },
];
export const config = {
	providers: [provideZonelessChangeDetection(), provideRouter(routes), provideClientHydration()],
};
