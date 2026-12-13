import { McpServer } from "@modelcontextprotocol/server";
import { registerGetTime } from "./tools/get-time.ts";
import { registerGreet } from "./tools/greet.ts";

// The factory createMcpHandler calls for every request. It builds a brand-new McpServer each time,
// so no request can see another request's server or its state (book lesson 17.4).
export function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });
	registerGreet(server);
	registerGetTime(server);
	return server;
}
