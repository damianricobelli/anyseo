import { onEdit } from "@examples/data";
import { useEffect } from "react";
import { Link, Meta, Outlet, Scripts, useParams, useRevalidator } from "react-router";

export default function Root() {
	const { locale = "en" } = useParams();
	const { revalidate } = useRevalidator();
	useEffect(() => onEdit(revalidate), [revalidate]);
	return (
		<html lang={locale}>
			<head>
				<meta charSet="utf-8" />
				<Meta />
			</head>
			<body>
				<nav>
					<Link to="/">Home</Link> <Link to="/about">About</Link> <Link to="/chair">Chair</Link>{" "}
					<Link to="/en/guide">Guide</Link> <Link to="/es/guide">Guía</Link> <Link to="/blog/hello">Hello</Link>{" "}
					<Link to="/blog/chairs">Chairs</Link> <Link to="/blog/secret">Draft</Link>{" "}
				</nav>
				<Outlet />
				<Scripts />
			</body>
		</html>
	);
}
