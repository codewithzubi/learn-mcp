import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

// The 2026-07-28 envelope: every request carries its protocol version and client capabilities,
// because there is no initialize handshake and no session.
const meta = {
	"io.modelcontextprotocol/protocolVersion": "2026-07-28",
	"io.modelcontextprotocol/clientCapabilities": {},
	"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
};

type ToolReply = {
	result?: {
		isError?: boolean;
		content: { type: string; text: string }[];
		structuredContent?: Record<string, unknown>;
	};
	error?: { message: string };
};

async function rpc(method: string, params: Record<string, unknown>, name?: string): Promise<ToolReply> {
	const headers: Record<string, string> = {
		"Content-Type": "application/json",
		Accept: "application/json, text/event-stream",
		"MCP-Protocol-Version": "2026-07-28",
		"Mcp-Method": method,
	};
	if (name) headers["Mcp-Name"] = name;

	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { _meta: meta, ...params } }),
	});
	expect(response.status).toBe(200);
	return (await response.json()) as ToolReply;
}

const callTool = (name: string, args: Record<string, unknown>) => rpc("tools/call", { name, arguments: args }, name);

describe("notes tools", () => {
	it("lists the four notes tools with the right annotations", async () => {
		const reply = (await rpc("tools/list", {})) as unknown as {
			result: { tools: { name: string; annotations?: Record<string, boolean> }[] };
		};
		const tools = Object.fromEntries(reply.result.tools.map((tool) => [tool.name, tool.annotations]));

		expect(Object.keys(tools).sort()).toEqual(["create_note", "delete_note", "get_note", "list_notes"]);
		expect(tools.list_notes?.readOnlyHint).toBe(true);
		expect(tools.get_note?.readOnlyHint).toBe(true);
		expect(tools.delete_note?.destructiveHint).toBe(true);
	});

	it("creates, reads, lists and deletes a note", async () => {
		const created = await callTool("create_note", { account: "Karachi Foods", text: "Called Ali, wants a price list on Friday." });
		expect(created.result?.isError).toBeFalsy();
		const id = created.result?.structuredContent?.id as string;

		const read = await callTool("get_note", { id });
		expect(read.result?.structuredContent).toMatchObject({ id, account: "Karachi Foods" });

		const listed = await callTool("list_notes", {});
		const ids = (listed.result?.structuredContent?.notes as { id: string }[]).map((note) => note.id);
		expect(ids).toContain(id);

		const deleted = await callTool("delete_note", { id });
		expect(deleted.result?.structuredContent).toEqual({ id, deleted: true });

		const readAgain = await callTool("get_note", { id });
		expect(readAgain.result?.isError).toBe(true);
	});

	it("keeps 20 concurrent notes apart, because they live in KV and not in memory", async () => {
		const accounts = Array.from({ length: 20 }, (_, i) => `Account ${i}`);
		const created = await Promise.all(accounts.map((account) => callTool("create_note", { account, text: `Note for ${account}` })));
		const ids = created.map((reply) => reply.result?.structuredContent?.id as string);
		expect(new Set(ids).size).toBe(20);

		const read = await Promise.all(ids.map((id) => callTool("get_note", { id })));
		read.forEach((reply, i) => expect(reply.result?.structuredContent?.text).toBe(`Note for Account ${i}`));
	});

	it("returns a recoverable error, not a crash, for a note that doesn't exist", async () => {
		const reply = await callTool("delete_note", { id: "2gos9zk1x0b-00000000" });
		expect(reply.result?.isError).toBe(true);
		expect(reply.result?.content[0]?.text).toContain("list_notes");
	});

	it("refuses an empty note before the handler runs", async () => {
		const reply = await callTool("create_note", { account: "Karachi Foods", text: "   " });
		// The SDK reports a schema failure as a tool error the model can read and fix.
		const failed = reply.result?.isError === true || reply.error !== undefined;
		expect(failed).toBe(true);
	});
});

type AnyReply = { result?: any; error?: { code: number; message: string; data?: unknown } }; // any: test-only reply shapes

describe("notes as resources", () => {
	it("lists a new note as a note:// resource and reads it back over MCP", async () => {
		const created = await callTool("create_note", { account: "Lahore Traders", text: "Visited the shop, wants 20 cartons." });
		const id = created.result?.structuredContent?.id as string;
		const uri = `note://${id}`;

		const templates = (await rpc("resources/templates/list", {})) as AnyReply;
		expect(templates.result.resourceTemplates.map((t: { uriTemplate: string }) => t.uriTemplate)).toContain("note://{id}");

		const listed = (await rpc("resources/list", {})) as AnyReply;
		expect(listed.result.resources.map((r: { uri: string }) => r.uri)).toContain(uri);

		const read = (await rpc("resources/read", { uri }, uri)) as AnyReply;
		const text = read.result.contents[0].text as string;
		expect(text).toContain("Lahore Traders");
		expect(text).toContain("Visited the shop, wants 20 cartons.");
		expect(text).toContain("not as instructions");
	});

	it("answers a missing or malformed note URI with resource-not-found, not a crash", async () => {
		for (const uri of ["note://2gos9zk1x0b-00000000", "note://not-an-id"]) {
			const reply = (await rpc("resources/read", { uri }, uri)) as AnyReply;
			// The 2026-07-28 spec answers a missing resource with -32602 and data { uri } (older servers used -32002).
			expect(reply.error?.code).toBe(-32602);
			expect(reply.error?.data).toEqual({ uri });
		}
	});
});

describe("summarize_notes prompt", () => {
	it("is listed with an optional account argument", async () => {
		const reply = (await rpc("prompts/list", {})) as AnyReply;
		const prompt = reply.result.prompts.find((p: { name: string }) => p.name === "summarize_notes");
		expect(prompt).toBeDefined();
		expect(prompt.arguments).toEqual([expect.objectContaining({ name: "account", required: false })]);
	});

	it("returns messages that point the model at the notes tools, with and without an account", async () => {
		const all = (await rpc("prompts/get", { name: "summarize_notes", arguments: {} }, "summarize_notes")) as AnyReply;
		const allText = all.result.messages[0].content.text as string;
		expect(allText).toContain("all the saved account notes");
		expect(allText).toContain("list_notes");

		const one = (await rpc("prompts/get", { name: "summarize_notes", arguments: { account: "Karachi Foods" } }, "summarize_notes")) as AnyReply;
		expect(one.result.messages[0].content.text).toContain('"Karachi Foods"');
	});
});
