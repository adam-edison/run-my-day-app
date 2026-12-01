# DR-0058: Local MCP Server over the REST API

**Status:** Accepted  
**Date:** 2026-11-30  
**Spike:** passed on 2026-11-30, tag `spike/dr-0058-tested`

## Context

The product vision states that AI agents use Run My Day through an MCP server, with the same powers the user has. No AI runs inside Run My Day. The user's AI app runs the model and calls the MCP server's tools.

The REST API signs clients in with API keys (DR-0057).

MCP facts:

- In the stdio transport, the AI app launches the MCP server as a subprocess on the user's computer.
- The MCP authorization spec is based on OAuth and applies to HTTP transports. Implementations that use stdio retrieve credentials from the environment.
- Claude Code adds a stdio server with an environment variable, such as an API key, through `claude mcp add --env`.
- Guides from Make, Files.com, Appwrite, and PagerDuty set an API key for Claude Desktop through an `env` block in `claude_desktop_config.json`.
- A GitHub issue reports a case where environment variables were not passed to an MCP server.

Example: a user asks Claude Desktop "What's left today?" Claude needs a tool that returns today's open tasks.

## Decision

- Run My Day publishes a local MCP server as a program, such as `npx run-my-day-mcp`.
- The AI app starts the program with the stdio transport.
- The program reads the server address and an API key from environment variables.
- Each MCP tool calls the REST API. The program has no rules of its own.
- The program has the permissions of its API key.

- Claude Code is the AI app that Run My Day checks. Other AI apps are not checked.

Example: you create the API key "Claude, read and write" and add the program to Claude Code with the key as an environment variable. You ask "What's left today?" Claude calls the program's tool, and the tool calls `GET /tasks?status=open` with the key.

## Alternatives Considered

A remote MCP server on the Run My Day server, rejected:

- The MCP spec bases authorization for HTTP transports on OAuth. DR-0057 defers OAuth.

No MCP server, rejected:

- AI apps would reach Run My Day only through a script or an OpenAPI tool.
- The product vision names an MCP server.

## Rationale

- Each tool calls the REST API, so the rules exist once, on the server.
- An API key in an environment variable follows the MCP spec for stdio.
- A local program needs no OAuth and adds no hosting cost.

## Consequences

- The user installs the program and pastes an API key into the AI app's config.
- The AI app's config file stores the key in plain text.
- In the spike, Claude Code 2.1.332 passed the key from the `env` block of `.mcp.json` to a stdio server built with `@modelcontextprotocol/sdk` 1.32.2. The server called a stub API with the key and returned both sample tasks with status 200. With a wrong key, the stub answered 401.
- `--env` takes several values, so the server name goes before the `--env` options: `claude mcp add --scope project --transport stdio run-my-day --env RUN_MY_DAY_API_KEY=… --env RUN_MY_DAY_URL=… -- <command>`. With the name after `--env`, Claude Code read the name as an environment variable and refused it.
- Each new REST endpoint that AI should use needs an MCP tool.

## Assumptions

None.

## Sources

### [Transports | Model Context Protocol](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

Retrieved 2026-11-30.

- In the stdio transport, the client launches the MCP server.

  > The client launches the MCP server as a subprocess.

### [Authorization | Model Context Protocol (2025-03-26)](https://modelcontextprotocol.io/specification/2025-03-26/basic/authorization)

Retrieved 2026-11-30.

- A stdio server retrieves credentials from the environment.

  > Implementations using an STDIO transport SHOULD NOT follow this specification …
  >
  > instead retrieve credentials from the environment.

### [Connect Claude Code to tools via MCP | Claude Code](https://code.claude.com/docs/en/mcp)

Retrieved 2026-11-30.

- Claude Code passes an API key to a stdio server as an environment variable.

  > claude mcp add --env AIRTABLE_API_KEY=YOUR_KEY --transport stdio airtable

### [Usage with Claude Desktop | Make](https://developers.make.com/mcp-server/usage-with-claude-desktop)

Retrieved 2026-11-30.

- A vendor guide sets an API key for Claude Desktop in the server's `env` block. The quote is not checked word for word.

### [Environment variables not passed to MCP servers | GitHub issue](https://github.com/anthropics/claude-code/issues/1254)

Retrieved 2026-11-30.

- A case was reported where environment variables were not passed to an MCP server. The quote is not checked word for word.
