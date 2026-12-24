import { Links, Meta, Outlet, Scripts } from "react-router";

export default function Root() {
	return (
		<html lang="en">
			<head>
				<Meta />
				<Links />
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
	);
}
