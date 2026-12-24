import { Component, input } from "@angular/core";
import { about, chair, guide, home } from "./seo";

@Component({ template: "<h1>Home</h1>" })
export class Home {
	constructor() {
		home.useSeo();
	}
}

@Component({ template: "<h1>About</h1>" })
export class About {
	constructor() {
		about.useSeo();
	}
}

@Component({ template: "<h1>The chair</h1>" })
export class Chair {
	constructor() {
		chair.useSeo();
	}
}

@Component({ template: "<h1>Guide</h1>" })
export class Guide {
	readonly locale = input.required<string>();
	constructor() {
		guide.useSeo(() => ({ params: { locale: this.locale() } }));
	}
}
