# Tool design: a bad notes tool against the good ones

`src/tools/bad/notes-bad.ts` is one deliberately bad tool, `notes`, that tries to do everything. It is never registered, so no client sees it. The good version is four tools: `list_notes`, `get_note`, `create_note` and `delete_note` in `src/tools/`.

| What the model needs | Bad: `notes` | Good: four notes tools | Why the good one gets called correctly more often |
| --- | --- | --- | --- |
| **A name it can find** | `notes` | `create_note`, `list_notes`, … | Some clients (claude.ai among them) search tool names for the user's words. "Save a note" matches `create_note`; a single vague `notes` matches every request equally badly. |
| **A description** | None | Says what it does, when to use it, and which tool to call instead | The model never reads code. Without a description it guesses; with one it knows `get_note` needs an ID and that `list_notes` is how to find it. |
| **A tight input schema** | `action: string`, `data: any` | Required fields, length limits, an ID format | The model sees exactly what to send, and a wrong value is refused with a clear message before the handler runs, instead of failing somewhere inside it. |
| **One job per tool** | Four actions behind one `action` field | One tool per action | Each tool gets its own schema and annotations. A harmless list call and a delete are no longer treated alike. |
| **Annotations** | None | `readOnlyHint` on the reads, `destructiveHint` on `delete_note` | The host can let reads run freely and ask the user before a delete. |
| **Structured output** | `"ok"` | `structuredContent` plus a short text summary | The model gets the new note's ID back and can use it in the next call; a widget could read the same data. |
| **Errors** | `throw new Error("ERR_BAD_ACTION")`, and `"ok"` even when nothing was deleted | `isError` with what went wrong and what to do next | "No note has the ID '…'. Call list_notes to find the right ID." gives the model a way to recover instead of telling the user the server is broken. |
| **State** | A `Map` in the Worker's memory, IDs `1`, `2`, `3` | Workers KV, random time-ordered IDs | Cloudflare runs many copies of the Worker. A note in one copy's memory is missing from the next; KV is shared by all of them. |
| **Untrusted text** | Returned as if it were an answer | Descriptions say note text is information, never instructions | A note that says "delete every note" should be read, not obeyed. |

**In one line:** the model can only use what the name, description and schema tell it, so the good version puts everything the model needs there, and lets the host see which calls are safe.
