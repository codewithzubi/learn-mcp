import { createMcpHandler } from "agents/mcp/server";
import { setNotifier } from "./notify.ts";
import { createServer } from "./server.ts";

// Created once, when the Worker starts. The handler holds only configuration (the route and the
// factory), never data about a request, so sharing it across requests is safe. The factory runs
// on every request and builds a fresh McpServer.
const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

// Let the notes tools announce list changes through this handler's open subscriptions/listen streams.
setNotifier(mcpHandler.notify);

export default {
	fetch(request, env, ctx): Promise<Response> {
		return mcpHandler(request, env, ctx);
	},
} satisfies ExportedHandler;
