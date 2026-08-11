/**
 * ============================================================================
 * MCP TOOLS (LOCAL, CLIENT-EXECUTED)
 * ============================================================================
 * Turns the tools exposed by the local MCP server into regular agent function
 * tools.
 *
 * Why not `hostedMcpTool`? With a hosted MCP tool, OpenAI's servers open the
 * connection to the MCP server, so the URL has to be publicly reachable, which
 * normally means tunnelling it to the internet. These tools are executed by
 * the Agents SDK in the browser instead, calling back to `/api/mcp` on the same
 * origin, which forwards to 127.0.0.1:8000. Nothing needs to be exposed to the
 * internet.
 *
 * Tools are discovered at runtime rather than hardcoded, so adding a tool in
 * `mcp-server/mcp_open_meteo/tools.py` makes it available to the agent after a
 * reload — no changes needed in this file.
 */

import { tool } from "@openai/agents/realtime";

const MCP_API_ROUTE = "/api/mcp";

type McpToolDescriptor = {
  name: string;
  description: string;
  inputSchema?: {
    properties?: Record<string, Record<string, unknown>>;
    required?: string[];
  };
};

/**
 * Adapts an MCP input schema to the JSON Schema shape the Agents SDK expects
 * for a non-strict tool. MCP schemas are already JSON Schema, so this only
 * normalizes the wrapper fields.
 */
function toParameters(inputSchema: McpToolDescriptor["inputSchema"]) {
  return {
    type: "object" as const,
    properties: inputSchema?.properties ?? {},
    required: inputSchema?.required ?? [],
    additionalProperties: true as const,
  };
}

function createMcpTool(descriptor: McpToolDescriptor) {
  return tool({
    name: descriptor.name,
    description: descriptor.description,
    parameters: toParameters(descriptor.inputSchema),
    // MCP schemas use optional params and defaults, which strict mode rejects.
    strict: false,
    async execute(args) {
      console.log(`Calling MCP tool "${descriptor.name}":`, args);

      const response = await fetch(MCP_API_ROUTE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: descriptor.name,
          arguments: args ?? {},
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          payload?.error ?? `MCP tool "${descriptor.name}" failed`
        );
      }
      return payload.content as string;
    },
  });
}

export type McpTool = ReturnType<typeof createMcpTool>;

/**
 * Fetches the MCP server's tool list and wraps each one as an agent tool.
 *
 * Returns an empty array if the MCP server isn't running, so the voice agent
 * still connects and works — it just won't have weather capabilities.
 */
export async function loadMcpTools(): Promise<McpTool[]> {
  try {
    const response = await fetch(MCP_API_ROUTE);
    const payload = await response.json();

    if (!response.ok) {
      console.warn("MCP tools unavailable:", payload?.error);
      return [];
    }

    const descriptors = (payload?.tools ?? []) as McpToolDescriptor[];
    console.log(
      `Loaded ${descriptors.length} MCP tools:`,
      descriptors.map((descriptor) => descriptor.name)
    );
    return descriptors.map(createMcpTool);
  } catch (error) {
    console.warn("Failed to load MCP tools:", error);
    return [];
  }
}
