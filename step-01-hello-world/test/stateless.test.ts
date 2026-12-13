import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

// The 2026-07-28 envelope: every request carries its protocol version and client capabilities,
// because there is no initialize handshake and no session.
const meta = {
	"io.modelcontextprotocol/protocolVersion": "2026-07-28",
	"io.modelcontextprotocol/clientCapabilities": {},
	"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
};

async function callTool(id: number, name: string, args: Record<string, unknown>) {
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json, text/event-stream",
			"MCP-Protocol-Version": "2026-07-28",
			"Mcp-Method": "tools/call",
			"Mcp-Name": name,
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: { _meta: meta, name, arguments: args },
		}),
	});
	expect(response.status).toBe(200);
	return (await response.json()) as {
		id: number;
		result: { isError?: boolean; structuredContent?: Record<string, string> };
	};
}

describe("stateless /mcp", () => {
	it("keeps 20 concurrent greet calls apart", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `Person ${i}`);

		// Fire every call at once, so a server shared between requests would have a chance to mix them up.
		const replies = await Promise.all(names.map((name, i) => callTool(i, "greet", { name })));

		replies.forEach((reply, i) => {
			expect(reply.id).toBe(i);
			expect(reply.result.structuredContent?.greeting).toBe(`Hello, Person ${i}! Welcome to Stockroom.`);
		});
	});

	it("returns a recoverable error for an unknown timezone", async () => {
		const reply = await callTool(1, "get_time", { timezone: "Lahore" });
		expect(reply.result.isError).toBe(true);
	});
});
