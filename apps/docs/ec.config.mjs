/** @type {import('astro-expressive-code').AstroExpressiveCodeOptions} */
export default {
	themes: ["github-light", "github-dark"],
	themeCssSelector: (theme) => `[data-theme="${theme.type}"]`,
	styleOverrides: {
		borderRadius: "10px",
		borderColor: "var(--line)",
		codeFontFamily: "'JetBrains Mono Variable', monospace",
		codeFontSize: "0.84rem",
		codeBackground: "var(--surface)",
		uiFontFamily: "'Inter Variable', sans-serif",
		frames: {
			shadowColor: "transparent",
			editorTabBarBackground: "var(--paper)",
			editorActiveTabBackground: "var(--surface)",
			terminalBackground: "var(--surface)",
			terminalTitlebarBackground: "var(--paper)",
			editorActiveTabIndicatorTopColor: "var(--link)",
		},
	},
};
