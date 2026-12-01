import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({ name: "run-my-day-spike", version: "0.0.1" });

server.registerTool(
  "list_tasks",
  { title: "List tasks", description: "List tasks from the Run My Day API" },
  async () => {
    const apiKey = process.env.RUN_MY_DAY_API_KEY ?? "";
    const baseUrl = process.env.RUN_MY_DAY_URL ?? "";
    console.error(`list_tasks: calling ${baseUrl}/tasks (key present: ${apiKey !== ""})`);
    const response = await fetch(`${baseUrl}/tasks`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const body = await response.text();
    const text = `status: ${response.status}\nbody: ${body}`;
    return { content: [{ type: "text", text }] };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("run-my-day-spike MCP server running on stdio");
