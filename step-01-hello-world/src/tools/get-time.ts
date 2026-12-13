import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const inputSchema = z.object({
	timezone: z
		.string()
		.trim()
		.min(1)
		.max(64)
		.optional()
		.describe(
			"An IANA timezone name such as 'Asia/Karachi' or 'America/New_York'. Leave it out for UTC. City names alone, like 'Lahore', are not valid.",
		),
});

const outputSchema = z.object({
	timezone: z.string().describe("The IANA timezone the time is shown in."),
	localTime: z.string().describe("The current date and time in that timezone, written for people."),
	utc: z.string().describe("The same moment as an ISO 8601 timestamp in UTC."),
});

// Returns true when the runtime's Intl data knows this IANA timezone name.
function isValidTimezone(timezone: string): boolean {
	try {
		new Intl.DateTimeFormat("en-US", { timeZone: timezone });
		return true;
	} catch {
		return false;
	}
}

export function registerGetTime(server: McpServer): void {
	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Get the current date and time, in UTC or in a given IANA timezone. Use this when the user asks what time or date it is, here or somewhere else. Turn a city into its IANA zone first (Lahore is 'Asia/Karachi').",
			inputSchema,
			outputSchema,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ timezone = "UTC" }) => {
			if (!isValidTimezone(timezone)) {
				// A recoverable error: the model can read it, fix the argument and call again.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `Unknown timezone '${timezone}'. Use an IANA name such as 'Asia/Karachi' or 'Europe/London'.`,
						},
					],
				};
			}

			const now = new Date();
			const localTime = new Intl.DateTimeFormat("en-GB", {
				timeZone: timezone,
				dateStyle: "full",
				timeStyle: "long",
			}).format(now);
			const result = { timezone, localTime, utc: now.toISOString() };

			// "GMT+5" alone doesn't name the zone, so add it, except for UTC, which the time already says.
			const text = timezone === "UTC" ? `It is ${localTime}.` : `It is ${localTime} (${timezone}).`;

			return {
				content: [{ type: "text", text }],
				structuredContent: result,
			};
		},
	);
}
