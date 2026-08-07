# Weather MCP Server Powered by the Open-Meteo API

This MCP server interfaces with the [Open-Meteo API](https://open-meteo.com/en/docs)
and offers tools to fetch current weather conditions and forecasts for any
location worldwide.

It is consumed by the app in `../sandbox`, which discovers these tools at runtime
through its `/api/mcp` route. Adding a tool in `mcp_open_meteo/tools.py` makes it
available to the voice agent after a page reload.

## Requirements

This project requires [uv](https://docs.astral.sh/uv/getting-started/installation/).

macOS / Linux:

```sh
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Windows:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

## Setup

```sh
uv sync
```

## Run

```sh
uv run mcp_open_meteo/server.py
```

This starts the server at `http://127.0.0.1:8000`, with the MCP endpoint at
`/mcp` over Streamable HTTP.

## Development

To work inside the virtual environment directly:

```sh
uv sync
source .venv/bin/activate
```

To leave it: `deactivate`

To point VS Code at the environment: open the Command Palette
(Shift + CMD/CTRL + P), select "Python: Select Interpreter", and choose the
`mcp-open-meteo` venv.

## Test with the MCP Inspector

With the server running, in a separate terminal:

```sh
npx @modelcontextprotocol/inspector
```

1. Set __Transport Type__ to __Streamable HTTP__
2. Set __URL__ to `http://127.0.0.1:8000/mcp`
3. Click __Connect__

## Run as an MCP server in VS Code

Open the Command Palette (Shift + CMD/CTRL + P) and select
"MCP: Open User Configuration". In `mcp.json`:

```json
{
  "servers": {
    "weather-server": {
      "type": "stdio",
      "command": "uv",
      "args": [
        "run",
        "--directory",
        "/absolute/path/to/mcp-server",
        "mcp-open-meteo"
      ]
    }
  },
  "inputs": []
}
```

## Run in Claude Desktop

Automatic install:

```sh
uv run mcp install mcp_open_meteo/server.py
```

Manual install — find the full path to `uv` with `which uv` (macOS/Linux) or
`where uv` (Windows), then edit `claude_desktop_config.json`:

- macOS / Linux: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `AppData\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "Open-Meteo Weather": {
      "command": "/opt/homebrew/bin/uv",
      "args": [
        "run",
        "--with",
        "mcp[cli]",
        "mcp",
        "run",
        "/absolute/path/to/mcp-server/mcp_open_meteo/server.py"
      ]
    }
  }
}
```
