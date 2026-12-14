import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live while they are graded.
		name: "learn-mcp-step-02",
		// Today's date in UTC. No nodejs_compat flag: Node.js compatibility is on by default from 2026-08-04.
		compatibilityDate: "2026-12-13",
		entrypoint,
		env: {
			// The Workers KV namespace for the notes. Every copy of the Worker reads the same data.
			// The ID comes from `cf kv namespaces create --title learn-mcp-step-02-notes`. It is not a secret.
			NOTES: bindings.kv({ id: "7d02f8a73a2e4515a6c51b1e65415182" }),
		},
	},
});
