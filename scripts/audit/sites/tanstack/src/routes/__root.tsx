import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";

export const Route = createRootRoute({
	component: () => (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body>
				<nav>
					<a href="/about">About</a> <a href="/chair">Chair</a> <a href="/en/guide">Guide</a>{" "}
					<a href="/es/guide">Guía</a> <a href="/blog/hello">Hello</a> <a href="/blog/secret">Draft</a>
				</nav>
				<Outlet />
				<Scripts />
			</body>
		</html>
	),
});
