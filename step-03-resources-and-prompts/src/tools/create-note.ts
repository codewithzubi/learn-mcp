import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { createNote, noteSchema } from "../notes/store.ts";
import { notesListChanged } from "../notify.ts";

const inputSchema = z.object({
	account: z
		.string()
		.trim()
		.min(1)
		.max(100)
		.describe("The customer account the note is about, for example 'Karachi Foods'."),
	text: z
		.string()
		.trim()
		.min(1)
		.max(2000)
		.describe(
			"The note itself, in the user's words, for example 'Called Ali, wants a price list on Friday.' At most 2,000 characters.",
		),
});

export function registerCreateNote(server: McpServer): void {
	server.registerTool(
		"create_note",
		{
			title: "Save an account note",
			description:
				"Save a new note about a customer account, such as a call, a visit or a follow-up a sales rep wants to remember. Use this when the user asks you to note, record, log or remember something about a customer. Returns the new note with its ID.",
			inputSchema,
			outputSchema: noteSchema,
			// It adds data but never changes or removes an existing note, so it isn't destructive.
			// It isn't idempotent either: calling it twice saves two notes.
			annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
		},
		async ({ account, text }) => {
			const note = await createNote(account, text);
			// A new note is a new note:// resource, so tell listening clients the list changed.
			notesListChanged();
			return {
				content: [{ type: "text", text: `Saved note ${note.id} about ${note.account}.` }],
				structuredContent: note,
			};
		},
	);
}
