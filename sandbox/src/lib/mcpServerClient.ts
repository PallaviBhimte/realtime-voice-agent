/**
 * ============================================================================
 * MCP CLIENT (SERVER SIDE ONLY)
 * ============================================================================
 * Connects to the local MCP server over Streamable HTTP.
 *
 * This runs inside the Next.js server, never in the browser. Keeping it here
 * means the MCP server only ever has to listen on 127.0.0.1: the browser talks
 * to `/api/mcp` on the same origin, and this module does the actual MCP call.
 *
 * @link https://modelcontextprotocol.io/docs/concepts/transports
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Address of the local MCP server. Override with env var `MCP_SERVER_URL`.
export const MCP_SERVER_URL =
  process.env.MCP_SERVER_URL ?? "http://127.0.0.1:8000/mcp";

// A single connection is reused across requests. MCP sessions are stateful, so
// reconnecting on every request would be both slow and wasteful.
let clientPromise: Promise<Client> | null = null;

async function connect(): Promise<Client> {
  const client = new Client({
    name: "voice-agent",
    version: "1.0.0",
  });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_SERVER_URL))
  );
  return client;
}

function getClient(): Promise<Client> {
  if (!clientPromise) {
    // Clear the cache on failure so the next request retries the connection
    // instead of replaying a rejected promise forever.
    clientPromise = connect().catch((error) => {
      clientPromise = null;
      throw error;
    });
  }
  return clientPromise;
}

/**
 * Runs an operation against the MCP server, reconnecting once if the cached
 * session has gone stale (typically because the Python server restarted).
 *
 * Only used for the read-only weather tools, so a retry is always safe here.
 */
export async function withMcpClient<T>(
  operation: (client: Client) => Promise<T>
): Promise<T> {
  try {
    return await operation(await getClient());
  } catch {
    clientPromise = null;
    return operation(await getClient());
  }
}
