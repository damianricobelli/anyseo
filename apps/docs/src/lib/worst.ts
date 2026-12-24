import audit from "../data/audit.json";
import evals from "../data/evals.json";
import type { Post } from "./post";
import { type Draft, LANGUAGES } from "./preview";

type Fixture = { draft: Draft; post: Post; audit: typeof audit; evals: typeof evals };

/** What real people write, and the edges of the data the landing draws. Only for `/dev/landing/<name>/`. */
export const FIXTURES: Record<string, Partial<Fixture>> = {
	demo: {},
	worst: {
		draft: {
			title: `Benachrichtigungseinstellungen & Kunststoffgartenmöbel "Đặng Thị Ngọc Hân" </title><script>alert(1)</script>`,
			description: `نور الهدى 🦊 ${"Solid oak, made to be repaired. ".repeat(12)}https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved`,
			price: 12345678.9,
			described: true,
			indexed: true,
			languages: Object.keys(LANGUAGES),
		},
		post: {
			title: "IMG_20250914_183022_HDR_portrait_edited_edited_final_v12_approved.HEIC",
			excerpt: "Đặng Thị Ngọc Hân wrote a very long introduction. ".repeat(40),
			draft: true,
		},
		audit: {
			...audit,
			results: audit.results.map((result, index) => ({
				...result,
				name: index === 2 ? "TanStack Start for React and Solid" : result.name,
				sitemap: "A resource route, written by hand, that joins three databases and a content service",
				versions: Object.fromEntries(
					Object.keys(result.versions).map((name) => [name, "16.5.3-canary.20261224.9f8e7d6c5b4a4c3d"]),
				),
			})) as unknown as typeof audit.results,
		},
		evals: {
			...evals,
			model: "Claude Haiku 5.5 with extended thinking",
			runs: evals.runs.map((run, index) => ({
				...run,
				label: index ? run.label : "Next.js alone, with the App Router and next-sitemap",
				lines: [1284567],
				steps: [1284],
			})),
		},
	},
	empty: {
		draft: { title: "", description: "", price: 0, described: true, indexed: true, languages: ["en"] },
		post: { title: "", excerpt: "", draft: false },
		evals: { ...evals, runs: evals.runs.map((run) => ({ ...run, lines: [0], steps: [1] })) },
	},
};
