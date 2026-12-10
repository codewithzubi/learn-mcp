# Step 00: Readiness Check, my results

Date: 2026-12-10

## Tool versions

| Tool | Version |
| --- | --- |
| Node.js | v26.5.0 (24 or later required) |
| npm | 11.17.0 |
| Git | 2.56.1.windows.1 |
| Wrangler (`npx wrangler --version`) | 4.171.0 |

## The seven checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Yes, by committing, tagging (`step-00-done`) and pushing this file in GitHub Desktop | Nothing extra |
| 2. The terminal | Yes. All four tools print a version. An environment variable set in one terminal window is gone in a new window, because it lives only in that window's session | Nothing extra |
| 3. Reading TypeScript | Yes. `quantity: 2.5` fails the `.int()` rule before any request, `await` waits for the `fetch` promise, and a 404 returns `{ ok: false, message: "Stock service answered 404" }` | Nothing extra |
| 4. HTTP, JSON and APIs | Yes. Status `200 OK`, `content-type: application/json; charset=utf-8`, `default_branch` is `main`, and a missing repo gives `404` | Nothing extra |
| 5. SQL basics | Yes. One row, `Karachi Foods \| 500`. Lahore Traders drops out because `WHERE` removes its only order (50). `customers.id` and `orders.id` are primary keys, and `orders.customer_id` is a foreign key to `customers.id` | Nothing extra |
| 6. Keeping secrets safe | Yes. `.gitignore` has `.dev.vars`, `.dev.vars.*` and `!.dev.vars.example`. Locally from `.dev.vars`, in production from `npx wrangler secret put NEON_URL`. A leaked key is rotated first, because deleting the commit is not enough on a public fork | Nothing extra |
| 7. Working with Claude | Yes. Worked in the Code tab of Claude Desktop (the fallback), with "never commit or push" in my first message. Started `build-mcp-server` myself (answer: a remote server over Streamable HTTP, no files edited), and asked Claude which permissions, folders and accounts it can use | Nothing extra |

## What I noticed about permissions

Claude's session was in auto mode, with no allow or deny rules, and Git Credential Manager is set up, so a `git push` was technically possible. From now on I will use a permission mode that asks before commands, and approve or refuse each one myself.
