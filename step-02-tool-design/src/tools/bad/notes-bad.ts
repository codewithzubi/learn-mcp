import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// ⚠️ A deliberately BAD tool, kept only to compare with the good notes tools (see TOOL-DESIGN.md).
// It is never registered in server.ts, so no client ever sees it. Each comment marks one mistake.

const memory = new Map<string, string>(); // Mistake: state in the Worker's memory, lost when another copy answers.

export function registerBadNotes(server: McpServer): void {
	server.registerTool(
		"notes", // Mistake: a vague name that matches nothing a user would say ("save a note about Karachi Foods").
		{
			// Mistake: no title, no description, so the model has to guess what the tool does and when to call it.
			inputSchema: z.object({
				action: z.string(), // Mistake: free text instead of an enum, so "add", "new" and "save" all reach the handler.
				data: z.any(), // Mistake: no shape and no limits, so anything at all gets through.
			}),
			// Mistake: no annotations. Reading and deleting share one tool, so the host can't ask before a delete.
		},
		async ({ action, data }) => {
			if (action === "create") {
				const id = String(memory.size + 1); // Mistake: guessable IDs that collide across Worker copies.
				memory.set(id, JSON.stringify(data));
				return { content: [{ type: "text", text: "ok" }] }; // Mistake: no ID returned, no structured content.
			}
			if (action === "get") return { content: [{ type: "text", text: memory.get(String(data)) ?? "null" }] };
			if (action === "delete") {
				memory.delete(String(data));
				return { content: [{ type: "text", text: "ok" }] }; // Mistake: says "ok" even when nothing was deleted.
			}
			throw new Error("ERR_BAD_ACTION"); // Mistake: an opaque error the model can't act on.
		},
	);
}
