import { Parser } from "htmlparser2";

export interface Head {
	titles: string[];
	descriptions: string[];
	canonicals: string[];
	robots: string[];
	languages: Record<string, string>;
	social: Record<string, string>;
	structured: string[];
	links: string[];
	refresh?: string;
	/** The language of `<html>`. */
	lang?: string;
}

/** Reads the whole document: some frameworks stream their metadata into the body. */
export function readHead(html: string): Head {
	const head: Head = {
		titles: [],
		descriptions: [],
		canonicals: [],
		robots: [],
		languages: {},
		social: {},
		structured: [],
		links: [],
	};
	let svg = 0;
	let text: string | undefined;
	let kind = "";
	const parser = new Parser({
		onopentag(name, attrs) {
			if (name === "html" && attrs.lang) head.lang = attrs.lang.trim();
			if (name === "svg") svg++;
			if (name === "title" && !svg) [text, kind] = ["", "title"];
			if (name === "script" && /^application\/ld\+json\b/i.test(attrs.type?.trim() ?? "")) [text, kind] = ["", "json"];
			if (name === "a" && attrs.href && !/\bnofollow\b/.test(attrs.rel ?? "")) head.links.push(attrs.href);
			if (name === "link" && attrs.href) {
				const rel = (attrs.rel ?? "").toLowerCase().split(/\s+/);
				if (rel.includes("canonical")) head.canonicals.push(attrs.href);
				if (rel.includes("alternate") && attrs.hreflang) head.languages[attrs.hreflang.toLowerCase()] = attrs.href;
			}
			if (name === "meta") {
				const key = (attrs.name ?? attrs.property ?? "").toLowerCase();
				const content = attrs.content ?? "";
				if (key === "description") head.descriptions.push(content.trim());
				if (key === "robots" || key === "googlebot") head.robots.push(content.toLowerCase());
				if (/^(og|twitter):/.test(key)) head.social[key] = content;
				if (attrs["http-equiv"]?.toLowerCase() === "refresh") head.refresh = /url=['"]?([^'"]+)/i.exec(content)?.[1];
			}
		},
		ontext(data) {
			if (text !== undefined) text += data;
		},
		onclosetag(name) {
			if (name === "svg") svg--;
			if (text === undefined || (name !== "title" && name !== "script")) return;
			if (kind === "title") head.titles.push(text.trim());
			else head.structured.push(text);
			text = undefined;
		},
	});
	parser.end(html);
	// A piece of a string keeps the whole string in memory: a copy lets go of the page's HTML.
	return structuredClone(head);
}
