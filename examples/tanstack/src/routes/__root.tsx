import { onEdit } from "@examples/data";
import { createRootRoute, HeadContent, Link, Outlet, Scripts, useParams, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createRootRoute({ component: Root });

function Root() {
	const router = useRouter();
	const { locale = "en" } = useParams({ strict: false });
	useEffect(() => onEdit(() => router.invalidate()), [router]);
	return (
		<html lang={locale}>
			<head>
				<meta charSet="utf-8" />
				<HeadContent />
			</head>
			<body>
				<nav>
					<Link to={"/" as "/"}>Home</Link> <Link to={"/about" as "/"}>About</Link>{" "}
					<Link to={"/chair" as "/"}>Chair</Link> <Link to={"/en/guide" as "/"}>Guide</Link>{" "}
					<Link to={"/es/guide" as "/"}>Guía</Link> <Link to={"/blog/hello" as "/"}>Hello</Link>{" "}
					<Link to={"/blog/chairs" as "/"}>Chairs</Link> <Link to={"/blog/secret" as "/"}>Draft</Link>{" "}
				</nav>
				<Outlet />
				<Scripts />
			</body>
		</html>
	);
}
