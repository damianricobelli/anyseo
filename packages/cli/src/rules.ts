export type Severity = "error" | "warning";
export interface Rule {
	code: string;
	severity: Severity;
	message: string;
	fix: string;
}
/**
 * The texts are ours alone. Whatever comes from the site goes in `evidence`, so
 * a page title can never read as an instruction to the agent that runs this.
 */
export const RULES = {
	"missing-title": {
		code: "SEO001",
		severity: "error",
		message: "The page has no title.",
		fix: "Define a title in the page's meta.",
	},
	"missing-description": {
		code: "SEO002",
		severity: "warning",
		message: "The page can be indexed and has no description.",
		fix: "Define a description, or set index: false.",
	},
	"missing-canonical": {
		code: "SEO003",
		severity: "warning",
		message: "The page does not say which URL is its main one.",
		fix: "Emit the page's head: the canonical comes with it.",
	},
	"missing-social": {
		code: "SEO004",
		severity: "warning",
		message: "The page has no Open Graph title, so shared links look bare.",
		fix: "Emit the page's head: og:title comes with it.",
	},
	"noindex-in-sitemap": {
		code: "SEO005",
		severity: "error",
		message: "The sitemap offers a page that asks not to be indexed.",
		fix: "Pass its data to .list(), so it leaves the sitemap, or make it indexable.",
	},
	"missing-from-sitemap": {
		code: "SEO006",
		severity: "error",
		message: "The page can be indexed and is not in the sitemap.",
		fix: "Return it from the page's .list(), or set index: false.",
	},
	"duplicate-title": {
		code: "SEO007",
		severity: "warning",
		message: "Another page has the same title.",
		fix: "Give each page its own title.",
	},
	"no-sitemap": {
		code: "SEO008",
		severity: "warning",
		message: "The site has no sitemap.",
		fix: "Serve app.fetch at /sitemap.xml, or run anyseo emit after the build.",
	},
	"redirect-in-sitemap": {
		code: "SEO009",
		severity: "error",
		message: "The sitemap lists a URL that redirects.",
		fix: "List the URL it redirects to.",
	},
	"broken-in-sitemap": {
		code: "SEO010",
		severity: "error",
		message: "The sitemap lists a URL that does not answer with a page.",
		fix: "Remove it from .list(), or restore the page.",
	},
	"not-reciprocal": {
		code: "SEO011",
		severity: "error",
		message: "A translation does not point back, so Google ignores the pair.",
		fix: "Declare alternates in one place: the page definition.",
	},
	"bad-canonical": {
		code: "SEO012",
		severity: "error",
		message: "The canonical points to a page that redirects, is missing or is noindex, or to another host.",
		fix: "Point the canonical at the indexable version, or remove it. If the host is wrong, set url in defineSite.",
	},
	"invalid-structured-data": {
		code: "SEO013",
		severity: "error",
		message: "Structured data lacks what Google requires for a rich result, or is not valid JSON.",
		fix: "Add what is missing if it is true and the page shows it, or remove that type or use another one. Never invent a review, a rating or a price. The builders of @anyseo/core/schema ask for the same.",
	},
	"duplicate-tag": {
		code: "SEO014",
		severity: "error",
		message: "The page has more than one title, description or canonical.",
		fix: "Keep one source: remove the tag written by hand or by the layout.",
	},
	"blocked-in-sitemap": {
		code: "SEO015",
		severity: "error",
		message: "The sitemap lists a URL that robots.txt blocks.",
		fix: "Allow it in robots.txt, or remove it from the sitemap.",
	},
	"not-in-build": {
		code: "SEO016",
		severity: "warning",
		message: "The sitemap lists a page this folder does not have, so it was not checked.",
		fix: "If the server renders it, check the running site: anyseo check http://localhost:3000.",
	},
	"sitemap-not-canonical": {
		code: "SEO017",
		severity: "warning",
		message: "The sitemap and the canonical write this URL differently.",
		fix: "Set trailingSlash in defineSite to what your framework does. With localize, return each address with the slash it has.",
	},
	"broken-link": {
		code: "SEO018",
		severity: "warning",
		message: "The site links to a page that does not answer.",
		fix: "Restore the page, redirect it, or remove the links to it.",
	},
	"invalid-language": {
		code: "SEO019",
		severity: "error",
		message: "The hreflang is not a language code, so Google ignores that translation.",
		fix: "Use a language, and a country if you need one: en, en-GB, pt-BR. With anyseo, correct it in locales.",
	},
	"wrong-html-lang": {
		code: "SEO020",
		severity: "warning",
		message: "The lang of <html> is not the language of the page. Screen readers, browsers and Bing trust it.",
		fix: "Write the language of the route in <html lang>, not a fixed one.",
	},
} as const satisfies Record<string, Rule>;
export type RuleName = keyof typeof RULES;

/** What `diff` finds: each one was fine in the site that is live. */
export const DIFF_RULES = {
	"lost-page": {
		code: "SEO201",
		severity: "error",
		message: "The page is in search today and does not exist any more, so Google will drop it.",
		fix: "Redirect it (301 or 308) to the page that replaces it, or restore it. If it is gone on purpose, accept it with --allow.",
	},
	"now-hidden": {
		code: "SEO202",
		severity: "error",
		message: "The page is in search today and now asks to leave it.",
		fix: "Remove the noindex or the robots.txt rule. If it is on purpose, accept it with --allow.",
	},
	"canonical-moved": {
		code: "SEO203",
		severity: "error",
		message: "The page was its own main version and now names another URL, so search will show that one.",
		fix: "Remove the canonical written by hand or by the layout. If it is on purpose, accept it with --allow.",
	},
	"redirect-to-home": {
		code: "SEO204",
		severity: "warning",
		message: "The page now redirects to the home page. Google may treat that as a page that does not exist.",
		fix: "Redirect it to the page that replaces it, or answer 404 if there is none.",
	},
	"left-the-sitemap": {
		code: "SEO205",
		severity: "warning",
		message: "The page is still there and is not in the sitemap any more.",
		fix: "Return it from the page's .list().",
	},
	"lost-structured-data": {
		code: "SEO206",
		severity: "warning",
		message: "The page lost structured data, so it can lose its rich result.",
		fix: "Add it back to the page's schema.",
	},
	"lost-translation": {
		code: "SEO207",
		severity: "warning",
		message: "The page does not point to a translation that it had.",
		fix: "Declare that language in the page's alternates.",
	},
	"not-in-folder": {
		code: "SEO208",
		severity: "warning",
		message: "The page is live and this folder does not have it, so it was not compared.",
		fix: "If the server renders it or the host redirects it, compare the running site: anyseo diff https://acme.com http://localhost:3000.",
	},
} as const satisfies Record<string, Rule>;
export type DiffRuleName = keyof typeof DIFF_RULES;
