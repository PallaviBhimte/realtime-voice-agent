# Voice Agent

A real-time, multimodal voice AI assistant that runs in the browser. Speech in,
speech out over WebRTC, with no send button. The model streams audio back while
the session stays open.

You can also type into the same session, send camera frames mid-conversation, and
interrupt the assistant while it is speaking.

Built with Next.js, TypeScript, and the OpenAI Agents SDK on top of the Realtime
API, with tools served over the Model Context Protocol (MCP).

## Features

- **Low-latency speech-to-speech**: streaming audio over a live WebRTC session
- **Text input**: send typed prompts into the same conversation
- **Multimodal input**: capture a camera frame and send it to the model
  mid-conversation
- **Barge-in**: interrupt the assistant while it is responding
- **Function / tool calling**: a Zod-validated local unit conversion tool
  (length, weight, volume, temperature, time)
- **Model Context Protocol (MCP)**: weather tools discovered at runtime from a
  separate MCP server
- **Output guardrails**: replies containing banned phrases are blocked and
  removed from the transcript

## Interface

![Voice Agent interface: chat panel with live transcript on the left, connection panel and event feed on the right](docs/demo.png)

A two-column layout.

**Left** is the chat panel: a live transcript of the conversation, controls to
mute the microphone, interrupt the response, and toggle the camera, plus a text
box for typed prompts.

**Right** is the connection panel (session state, connect/disconnect, restart)
and an event feed streaming the raw Realtime API events. The event feed is the
fastest way to see which tools fired and when.

## Prerequisites

| Requirement | Why |
| --- | --- |
| Node.js 20+ | Runs the web app |
| [uv](https://docs.astral.sh/uv/getting-started/installation/) | Manages the Python MCP server |
| OpenAI API key | Get one at [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| Microphone | Required for voice input |

## Setup

**1. Install app dependencies**

```sh
cd sandbox
npm install
```

**2. Install MCP server dependencies**

```sh
cd mcp-server
uv sync
```

**3. Add your API key**

Create `sandbox/.env.local`:

```
OPENAI_API_KEY=sk-your-key-here
```

## Running locally

Two processes, in two terminals.

**Terminal 1: MCP server (port 8000)**

```sh
cd mcp-server
uv run mcp_open_meteo/server.py
```

**Terminal 2: web app (port 9307)**

```sh
cd sandbox
npm run dev
```

Open **http://localhost:9307**, click **Start session**, and allow microphone
access when prompted. The assistant sends a greeting as soon as the session
connects.

The MCP server is optional. Without it everything works except weather lookups.

## Example prompts

| Prompt | Behavior |
| --- | --- |
| "What's the weather in Tokyo right now?" | Hands off to the weather agent, calls `get_current_weather`, describes the result |
| "Will it rain in London this week?" | Calls `get_weather_forecast` for a 7-day outlook |
| "How many kilometers is 5 miles?" | Calls the local `unit_conversion` tool |
| "What's 72 degrees Fahrenheit in Celsius?" | Temperature conversion, no network call |
| "What time is 14:30 in 12-hour format?" | Time format conversion |

Toggle the camera and hold up an object to ask about what it sees.

## Project structure

```
.
├── sandbox/          Next.js app (port 9307)
└── mcp-server/       Python MCP server for weather data (port 8000)
```

`sandbox/`:

| Path | Purpose |
| --- | --- |
| `src/app/page.tsx` | Root page |
| `src/app/api/token/` | Mints ephemeral Realtime tokens; keeps the API key server-side |
| `src/app/api/mcp/` | Proxies tool discovery and tool calls to the MCP server |
| `src/lib/useRealtimeAgent.ts` | Session setup: agents, tools, handoffs, guardrails, event handling |
| `src/tools/unitConversionTool.ts` | Local function tool |
| `src/tools/mcpTools.ts` | Wraps discovered MCP tools as agent function tools |
| `src/components/realtime/` | Chat UI, connection panel, event feed |
| `src/components/CameraCapture.tsx` | Camera frame capture |

`mcp-server/`:

| Path | Purpose |
| --- | --- |
| `mcp_open_meteo/server.py` | Entry point; registers tools and starts the server |
| `mcp_open_meteo/tools.py` | The five weather tools |
| `mcp_open_meteo/api_client.py` | Open-Meteo HTTP client |

## Multi-agent architecture

A multi-agent system: two LLM-backed agents connected by a handoff. The main agent
handles general conversation and unit conversion. Weather questions are handed off
to a weather agent that owns the MCP tools, then control returns to the main agent.

Defaults live in `src/lib/useRealtimeAgent.ts`:

| Setting | Default |
| --- | --- |
| Model | `gpt-realtime` |
| Voice | `cedar` |
| Banned phrases | Short example list |

MCP tools are discovered at page load rather than hardcoded. Add a tool to
`mcp-server/mcp_open_meteo/tools.py`, reload the page, and the agent can call it,
with no frontend changes required.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Session won't connect | Check `OPENAI_API_KEY` in `sandbox/.env.local`, then restart the dev server |
| No weather results | MCP server isn't running; start it in Terminal 1 |
| No audio input | Grant microphone permission in the browser and check the mute toggle |
| `EADDRINUSE` | Port 9307 or 8000 is taken; free it or change the port |

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Zod · Tailwind CSS ·
OpenAI Agents SDK · OpenAI Realtime API · WebRTC ·
Model Context Protocol (MCP) · Python · FastMCP · Open-Meteo
