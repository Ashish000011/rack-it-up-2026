# Pahunch as an MCP server

Pahunch ships a [Model Context Protocol](https://modelcontextprotocol.io) server, so an AI coding assistant — Claude Code, Cursor, VS Code, OxCode — can check the page it is writing while it writes it, instead of finding out at review time that a blind person cannot tell which OTP box is which. `bin/pahunch-mcp.js` speaks newline-delimited JSON-RPC 2.0 over stdio, adds no dependencies of its own, and offers two tools: `check_page`, which returns the score, the grade, the number of blockers and every issue with who it stops and up to three places, and `fix_page`, which returns the auto-fixed HTML plus a list of what was fixed and which fixes still need a person to check the wording. It never writes a file — the assistant decides what to save.

## Add it to Claude Code

```sh
claude mcp add pahunch -- npx -y -p github:Ashish000011/rack-it-up-2026 pahunch-mcp
```

## Add it to VS Code or Cursor

The same server, from a configuration file. In Cursor this goes in `.cursor/mcp.json`; in VS Code it goes in `.vscode/mcp.json` under the key `"servers"` instead of `"mcpServers"`, with the same contents:

```json
{
  "mcpServers": {
    "pahunch": {
      "command": "npx",
      "args": ["-y", "-p", "github:Ashish000011/rack-it-up-2026", "pahunch-mcp"]
    }
  }
}
```

## From a local clone

Working on Pahunch itself, or pinned to a checkout, run the file directly:

```sh
git clone https://github.com/Ashish000011/rack-it-up-2026
cd rack-it-up-2026
npm install
```

```sh
claude mcp add pahunch -- node /path/to/rack-it-up-2026/bin/pahunch-mcp.js
```

```json
{
  "mcpServers": {
    "pahunch": {
      "command": "node",
      "args": ["/path/to/rack-it-up-2026/bin/pahunch-mcp.js"]
    }
  }
}
```

On Windows the path is written with doubled backslashes, such as `C:\\code\\rack-it-up-2026\\bin\\pahunch-mcp.js`. A `path` you give the tools is read relative to the directory the server runs in, so start it in the project you are working on.

## What to ask for

- "Check web/samples/bank-kyc.html with Pahunch and fix the blockers."
- "I've just written the payment page — check it with Pahunch and tell me who it stops."
- "Fix this page with Pahunch and list the fixes I still have to check by hand."

The colour-contrast and tap-target checks need a real browser, so they run on the [website](https://ashish000011.github.io/rack-it-up-2026/) but not here; everything else the command-line tool finds, these tools find too.
