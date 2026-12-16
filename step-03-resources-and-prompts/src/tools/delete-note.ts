import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { deleteNote, noteIdSchema } from "../notes/store.ts";
import { notesListChanged } from "../notify.ts";

const inputSchema = z.object({ id: noteIdSchema });

const outputSchema = z.object({
	id: z.string().describe("The ID of the note that was deleted."),
	deleted: z.literal(true).describe("Always true: a note that wasn't found returns an error instead."),
});

export function registerDeleteNote(server: McpServer): void {
	server.registerTool(
		"delete_note",
		{
			title: "Delete an account note",
			description:
				"Permanently delete one account note by its ID. Use this only when the user clearly asks to delete or remove a specific note. If you aren't sure which note they mean, call list_notes and confirm with the user first. This can't be undone.",
			inputSchema,
			outputSchema,
			// destructiveHint tells the host this removes data, so it can ask the user before calling it.
			// Deleting the same ID twice leaves the same result, so it is idempotent.
			annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
		},
		async ({ id }) => {
			if (!(await deleteNote(id))) {
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `No note has the ID '${id}', so nothing was deleted. Call list_notes to find the right ID.`,
						},
					],
				};
			}

			// The note's resource is gone, so tell listening clients the list changed.
			notesListChanged();
			const result = { id, deleted: true as const };
			return { content: [{ type: "text", text: `Deleted note ${id}.` }], structuredContent: result };
		},
	);
}
