import { Component } from "@angular/core";
import { RouterLink, RouterOutlet } from "@angular/router";

@Component({
	selector: "app-root",
	imports: [RouterLink, RouterOutlet],
	template: `<nav><a routerLink="/">Home</a> <a routerLink="/about">About</a> <a routerLink="/chair">Chair</a> <a routerLink="/en/guide">Guide</a> <a routerLink="/es/guide">Guía</a> <a routerLink="/blog/hello">Hello</a> <a routerLink="/blog/chairs">Chairs</a> <a routerLink="/blog/secret">Draft</a> </nav><router-outlet />`,
})
export class App {}
