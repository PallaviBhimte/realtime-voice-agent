# Voice Agent Web App

The Next.js app for the voice agent. It contains the browser UI and the two API
routes that run on the server.

Weather tools come from the MCP server in `../mcp-server`. That server is
optional. Without it, everything works except weather lookups.

## Setup

```sh
npm install
```

Create `.env.local` in this folder:

```
OPENAI_API_KEY=sk-your-key-here
```

## Run

```sh
npm run dev
```

Open http://localhost:9307 and click **Start session**.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 9307 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build on port 9307 |
| `npm run lint` | Run ESLint |

## Structure

```
src/
├── app/           Pages and API routes
├── components/    UI
├── lib/           Agent session and MCP client
└── tools/         Tools the agent can call
```

| Path | Purpose |
| --- | --- |
| `src/app/page.tsx` | The page you see |
| `src/app/layout.tsx` | Root layout and page metadata |
| `src/app/api/token/route.ts` | Creates ephemeral Realtime tokens |
| `src/app/api/mcp/route.ts` | Lists and calls MCP tools |
| `src/lib/useRealtimeAgent.ts` | Sets up the agents, tools, handoffs, and guardrails |
| `src/lib/mcpServerClient.ts` | Connects to the MCP server (server side only) |
| `src/tools/unitConversionTool.ts` | Unit conversion tool |
| `src/tools/mcpTools.ts` | Turns MCP tools into agent tools |
| `src/components/realtime/` | Chat panel, connection panel, event feed |
| `src/components/CameraCapture.tsx` | Camera frame capture |
| `src/components/ui/` | Button, card, and textarea primitives |

## API routes

Both run on the server, so your API key never reaches the browser.

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/token` | GET | Returns a short-lived token for the Realtime session |
| `/api/mcp` | GET | Lists the tools the MCP server exposes |
| `/api/mcp` | POST | Calls one tool with `{ name, arguments }` |

## Environment variables

Set these in `.env.local`.

| Variable | Required | Default |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | none |
| `MCP_SERVER_URL` | No | `http://127.0.0.1:8000/mcp` |
| `NEXT_PUBLIC_AUTH_SERVER_URL` | No | `/api/token` |

## Defaults

Change these in `src/lib/useRealtimeAgent.ts`.

| Setting | Default |
| --- | --- |
| Model | `gpt-realtime` |
| Voice | `cedar` |
| Banned phrases | Short example list |

