// Start renders on the server, so the running site is what gets checked.
import { check } from "@anyseo/cli";
import { preview } from "vite";

const server = await preview({ preview: { port: 0, host: "127.0.0.1" }, logLevel: "error" });
const { port } = server.httpServer.address();
const report = await check({ root: process.cwd(), target: `http://127.0.0.1:${port}` });
await server.close();
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok && !report.warnings && report.pages === 8 ? 0 : 1);
