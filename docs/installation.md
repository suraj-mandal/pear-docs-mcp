# Installation

## Prerequisites

- Node.js 18 or newer
- npm

## Steps

```bash
# 1. Install dependencies
npm install

# 2. Generate the documentation snapshot (data/docs.json).
#    The repository already includes a snapshot, so this step is only
#    required if the file is missing or you want the latest content.
npm run fetch

# 3. (Optional) Run the server directly to confirm it starts
npm start
```

When started, the server prints a readiness line to standard error and then waits for MCP
messages on standard input. This is expected; the server communicates over stdio and is
normally launched by an MCP client rather than run interactively.

## Registering with an MCP client

Replace the path below with the absolute path to `src/index.js` on your machine.

### Claude Code

Register the server for the current project:

```bash
claude mcp add pear-docs -- node /absolute/path/to/pear_tool/src/index.js
```

Register it globally so it is available in every project:

```bash
claude mcp add -s user pear-docs -- node /absolute/path/to/pear_tool/src/index.js
```

Verify the registration and health:

```bash
claude mcp list
```

The server should appear as `pear-docs` with a `Connected` status. Tools are loaded when a
session starts, so open a new Claude Code session after registering.

### Claude Desktop and other clients

Add an entry to the client's `mcpServers` configuration:

```json
{
  "mcpServers": {
    "pear-docs": {
      "command": "node",
      "args": ["/absolute/path/to/pear_tool/src/index.js"]
    }
  }
}
```
