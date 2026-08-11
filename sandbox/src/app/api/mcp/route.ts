/**
 * ============================================================================
 * MCP BRIDGE ROUTE
 * ============================================================================
 * Same-origin bridge between the browser and the local MCP server.
 *
 * GET  /api/mcp  -> list the tools the MCP server exposes
 * POST /api/mcp  -> call one of those tools, body: { name, arguments }
 *
 * The browser cannot call the MCP server directly (no CORS headers, and the
 * server binds to 127.0.0.1), so every call is proxied through here.
 */

import { NextResponse } from "next/server";
import { MCP_SERVER_URL, withMcpClient } from "@/lib/mcpServerClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Text blocks are the only content type these weather tools return.
type TextContent = { type: string; text?: string };

function unreachable(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error("MCP server unreachable:", message);
  return NextResponse.json(
    {
      error:
        `Cannot reach the MCP server at ${MCP_SERVER_URL}. ` +
        `Start it with: cd mcp-server && uv run mcp_open_meteo/server.py`,
    },
    { status: 503 }
  );
}

/**
 * Lists available MCP tools so the browser can turn them into agent tools.
 */
export async function GET() {
  try {
    const { tools } = await withMcpClient((client) => client.listTools());
    return NextResponse.json({
      tools: tools.map((mcpTool) => ({
        name: mcpTool.name,
        description: mcpTool.description ?? "",
        inputSchema: mcpTool.inputSchema,
      })),
    });
  } catch (error) {
    return unreachable(error);
  }
}

/**
 * Executes a single MCP tool call and flattens the result to plain text,
 * which is what the realtime model consumes as the tool output.
 */
export async function POST(request: Request) {
  let body: { name?: unknown; arguments?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = body?.name;
  if (typeof name !== "string" || !name) {
    return NextResponse.json(
      { error: "Request body must include a tool 'name'" },
      { status: 400 }
    );
  }

  const args =
    body?.arguments && typeof body.arguments === "object"
      ? (body.arguments as Record<string, unknown>)
      : {};

  try {
    const result = await withMcpClient((client) =>
      client.callTool({ name, arguments: args })
    );

    const text = ((result.content ?? []) as TextContent[])
      .filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("\n")
      .trim();

    if (result.isError) {
      console.error(`MCP tool "${name}" reported an error:`, text);
      return NextResponse.json(
        { error: text || `MCP tool "${name}" reported an error` },
        { status: 502 }
      );
    }

    return NextResponse.json({
      content: text || "The tool returned no content.",
    });
  } catch (error) {
    return unreachable(error);
  }
}
