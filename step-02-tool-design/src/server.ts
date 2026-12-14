import { McpServer } from "@modelcontextprotocol/server";
import { registerCreateNote } from "./tools/create-note.ts";
import { registerDeleteNote } from "./tools/delete-note.ts";
import { registerGetNote } from "./tools/get-note.ts";
import { registerListNotes } from "./tools/list-notes.ts";

// The factory createMcpHandler calls for every request. It builds a brand-new McpServer each time,
// so no request can see another request's server or its state (book lesson 17.4).
export function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-02", version: "1.0.0" });
	registerListNotes(server);
	registerGetNote(server);
	registerCreateNote(server);
	registerDeleteNote(server);
	return server;
}
