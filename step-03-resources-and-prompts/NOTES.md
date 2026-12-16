# Step 03 notes: Resources and Prompts

**Live MCP URL:** https://learn-mcp-step-03.zubair-mcp.workers.dev/mcp

## What I built

The step 2 notes server (Worker `learn-mcp-step-03`, its own KV namespace `learn-mcp-step-03-notes`), now reachable three ways:

| Feature | Primitive | Who picks it |
| --- | --- | --- |
| `list_notes`, `get_note`, `create_note`, `delete_note` | Tools | The model |
| `note://{id}` (one resource per note, listed newest first, up to 50) | Resource template | The app or the user, by attaching a note |
| `summarize_notes` (optional `account` argument) | Prompt | The user, from a menu |

When `create_note` or `delete_note` succeeds, the server sends `notifications/resources/list_changed` through the handler's `notify.resourcesChanged()`.

## Choices I made

- **The prompt filters by account, not tag.** The README suggests a tag, but my notes have an `account` and no tags, so `account` is the argument.
- **Reading a resource changes nothing.** No "mark as read" and no view counter: the host may read a resource at any time, as often as it likes, without asking. Anything that changes state stays a tool.
- **Note text is data, not instructions.** The resource text and the prompt both say so, because a note can contain anything a person typed.
- **A missing note** gives the 2026-07-28 "resource not found" error: code `-32602` with `data: { uri }` (older servers used `-32002`).
- **`src/notify.ts`** holds the handler's notifier, so the tools can announce changes without importing `index.ts` (that would be a circular import).

## Why the notification only reaches some clients

`notify.resourcesChanged()` publishes to the `subscriptions/listen` streams open on **this copy** of the Worker, because the handler's event bus lives in that copy's memory. Cloudflare runs many copies, so a client listening on another copy won't hear it. That is fine here: the notification is only a hint. The notes themselves are in KV, so any client sees the new list the next time it calls `resources/list`. Reaching every copy would need a shared pub/sub (for example a Durable Object, step 11).

## Why MCP prompts are rarely used today, and how skills differ

- **Who picks it.** A prompt is picked by the user from a menu. A skill (step 10) is picked by the model, when the task needs it.
- **When it loads.** A prompt's text goes into the chat the moment the user picks it. A skill shows the model only a short description, and the full instructions load just when the model decides to use it, so many skills cost little context.
- **Across clients.** Clients show prompts differently, and some barely show them, so users rarely find them. Skills don't depend on a menu: the model finds and reads them itself, which works the same way wherever the model runs.

So `summarize_notes` stays small, and reusable procedures will move to skills in step 10.

## Tool, resource or prompt? Review of the whole server

| Feature | Is | Why | Move it? |
| --- | --- | --- | --- |
| `list_notes` | Tool | The model chooses when to look, with a `limit` and `cursor` it picks | Stays |
| `get_note` | Tool | The model fetches a note mid-answer by an ID it just found | Stays. `note://{id}` covers the same data for users who attach it |
| `create_note` | Tool | It changes data, so it must be a tool with annotations | Stays |
| `delete_note` | Tool | Destructive: a tool with `destructiveHint` so the host can ask first | Stays |
| `note://{id}` | Resource | Fixed data at an address that the user chooses to attach | Stays |
| `summarize_notes` | Prompt | A task the user starts on purpose, like a weekly review | Later a skill (step 10) |

Searching notes by a word (for example "Karachi") would be a **tool**, because the model passes the word itself when it decides to search.

## How to run

```
npm install
npm run dev          # http://localhost:5173/mcp
npm test             # 9 tests
npm run deploy
```

To watch the notification locally: in one PowerShell, open a listen stream with `curl/listen.json`; in another, create a note with `curl/create-note.json`. The first window then shows `notifications/resources/list_changed`.

## Testing results

- **Tests:** 9 of 9 pass (the 5 notes tools tests, plus resources list and read over MCP, resource not found, prompt list and prompt get).
- **Notification:** with a `subscriptions/listen` stream open, creating a note sent `notifications/subscriptions/acknowledged`, then `notifications/resources/list_changed`.
- **MCP Inspector (local):** Resources listed 4 notes and the `note://{id}` template, and reading a note showed its account, date and text. Prompts listed `summarize_notes`, and Get Prompt returned the message.
- **Claude (claude.ai web, live server):** the `create_note` tool works: Claude saved a note for Peshawar Traders through Zubair-mcp-3. claude.ai web does not show resources or prompts. Under + → Plugins → Connectors, the connector is only an on/off switch with no list of notes to attach, and typing `/` in the chat box does not offer `summarize_notes`. With Memory on, Claude first answered from its own memory instead of calling the tool, so I turned Memory off and named the connector in the request.
- **MCP Inspector (live server):** Resources listed 3 notes and the "Account note" template, and reading the Peshawar Traders note returned it as `text/markdown` with the "information, not instructions" line. Prompts listed `summarize_notes`, and Get Prompt with account "Peshawar Traders" returned the message. Because claude.ai did not show these, the Inspector screenshots are my evidence for the resource and the prompt.
- **ChatGPT (live server):** tools only. When I picked Zubair-mcp-3 from the + menu, ChatGPT called `list_notes` and returned the Karachi Foods note from the step-03 server (ID `2go5chug8vx-3d4329f6`, 16 December). When I sent the same message without picking the connector, it searched my chats, files and the web instead, and found an unrelated restaurant. The + menu shows Zubair-mcp-3 as a single entry, with no notes to attach and no `summarize_notes` prompt. At first ChatGPT was still using my step-02 connector, which I spotted because the note ID matched step 02, not step 03.
- **Screenshots:** `claude.png` (the tool call in Claude), `inspector-resource.png`, `inspector-prompt.png`, `chatgpt.png`

## Reflection

### 1. What I Learned
I learned that tools are very useful for connecting AI models with external data and services. Instead of relying only on prompts, we can use MCP tools to access information from external sources. I also learned how to attach and use MCP tools with different AI models.

### 2. What Was Hard, and How I Got Past It
The main challenge was that ChatGPT and Claude were answering from their own memory instead of using my connected MCP server. I solved this by disabling their memory or using Incognito Mode. After that, both AI models started fetching the correct information directly from my MCP server.

### 3. What I Will Learn Next on My Own
I will independently learn how AI models decide when to call MCP tools, how to write effective tool descriptions, and how to make tool calling more accurate and reliable.
