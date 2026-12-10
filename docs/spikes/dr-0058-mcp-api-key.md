# Spike test: DR-0058, an API key passed to a local MCP server

Question: does Claude Code pass an API key from an environment variable to a local stdio MCP server, so the server can call an HTTP API with it?

## Known limits

- The spike calls a stub API, not the Run My Day server, because no server exists yet.
- Only Claude Code is checked. Other AI apps are not checked.

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0058`.

```
git worktree add ../spike-dr-0058 spike/dr-0058-mcp-api-key
cd ../spike-dr-0058/spikes/mcp-api-key
npm ci
```

The package scripts name the MCP server by an absolute path, `/Users/aedison/repositories/spike-dr-0058-mcp/mcp-server.ts`, where the spike first ran. Change that path in `package.json` to this folder's `mcp-server.ts` before running them.

- `stub-api.ts` serves `GET /tasks` on `http://127.0.0.1:4599`. With the header `Authorization: Bearer spike-key-123`, it returns two tasks. Without it, it returns 401.
- `mcp-server.ts` is a stdio MCP server with one tool, `list_tasks`. It reads `RUN_MY_DAY_API_KEY` and `RUN_MY_DAY_URL` from the environment and calls `GET /tasks` with the key.

## Steps

1. Run `npm run stub` in its own terminal.
2. Run `npm run mcp:add-good`. It registers the server for this folder only, with the right key.
3. Run `npm run check`. Note the output.
4. Run `npm run mcp:remove`, then `npm run mcp:add-bad`. It registers the server again, with a wrong key.
5. Run `npm run check`. Note the output.
6. Run `npm run mcp:remove`, and stop the stub.

## Pass condition

Step 3 prints both tasks with status 200. Step 5 prints status 401.

## Result

- Date: 2026-11-30
- Claude Code 2.1.332, `@modelcontextprotocol/sdk` 1.32.2, `zod` 4.6.7, `tsx` 4.23.15
- Step 3, right key: pass.

  ```
  status: 200
  body: [{"title":"Pack gym bag","status":"open"},{"title":"Stretch hips","status":"open"}]
  ```

- Step 5, wrong key: pass.

  ```
  status: 401
  body: {"error":"invalid api key"}
  ```

- Notes:
  - The documented order, with the server name after the `--env` options, failed: `Invalid environment variable format: run-my-day-spike, environment variables should be added as: -e KEY1=value1 -e KEY2=value2`. `--env` takes several values, so it read the server name as one of them. With the server name before the `--env` options, the command worked.
  - The generated `.mcp.json` has an `env` block with both variables.
  - In `-p` mode, Claude Code started the server from `.mcp.json` with no approval prompt.

## Conclusion

Run My Day plans a small program that lets AI apps, such as Claude Code, read and change your tasks. That program has to prove to the Run My Day server who you are, with an API key. This test checked that Claude Code hands the key to the program, and that the program can use it.

It does. With the right key, the program got the tasks back. With a wrong key, the server refused it. The only surprise was the order of the setup command: the program's name has to come before the key settings. DR-0058 is accepted.
