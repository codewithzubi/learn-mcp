# Step 01: Hello World, my notes

**Live MCP URL:** https://learn-mcp-step-01.zubair-mcp.workers.dev/mcp

## What I built

A minimal remote MCP server for Stockroom, written in TypeScript and running on Cloudflare Workers as the Worker `learn-mcp-step-01`. It serves MCP over Streamable HTTP at `/mcp` and has two tools:

- `greet`: takes a required `name` and returns a friendly greeting.
- `get_time`: takes an optional IANA `timezone` (for example `Asia/Karachi`) and returns the current time there.

Every other path, such as `/`, returns 404, because the server only answers at `/mcp`.

## Choices I made

- **Stateless server.** `src/index.ts` creates the handler once, with Cloudflare's `createMcpHandler`, and gives it a factory (`src/server.ts`) that builds a new `McpServer` for every request. Nothing about a request is kept in module scope, so concurrent requests can't mix up their data.
- **MCP SDK v2** (`@modelcontextprotocol/server`), not the old `@modelcontextprotocol/sdk` (v1) and not the deprecated `McpAgent` class.
- **Zod 4 schemas** for each tool's input, in `src/tools/`.
- **Cloudflare CLI (`cf`)** with `cloudflare.config.ts`. `compatibilityDate` is set in UTC, with no `nodejs_compat` flag.

## How to run, test and deploy

Run these from inside `step-01-hello-world/`:

```bash
npm install          # install the packages
npm run dev          # start the server locally at http://localhost:5173/mcp
npm test             # stateless test: 20 concurrent greet calls, each gets its own name back
npm run typecheck    # generate Worker types and type-check with TypeScript
npx cf deploy        # deploy to Cloudflare (needs npx cf auth login first)
```

To inspect the server, run `npx @modelcontextprotocol/inspector`, choose **Streamable HTTP**, enter the local or live `/mcp` URL, click **Connect**, then **List Tools** and run `greet` and `get_time`.

## Testing results

- MCP Inspector (local): `greet` and `get_time` both worked.
- Tests: 2 passed. Typecheck: no errors.
- Claude: called `greet` through the custom connector (`claude.png`).
- ChatGPT: called `greet` through the custom MCP server (`chatgpt.png`).

## Reflection

<!-- Write these three lines yourself, in your own words. -->

- **What I learned:? Building, testing, connecting, and deploying my first Stateless MCP Server.**
- **What was hard, and how I got past it:? Understanding MCP configuration and tool testing, which I overcame through MCP Inspector and repeated testing**
- **What I will learn next on my own:? Stateful MCP Servers, database integration, authentication, and advanced MCP applications.**
