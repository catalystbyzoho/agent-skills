# Using Catalyst Skills with Cursor

## Installation

```bash
git clone --branch v2.2.0 https://github.com/catalystbyzoho/agent-skills.git ~/.cursor/plugins/local/catalyst-by-zoho
```

To update, use the new release tag in the existing checkout.

```bash
git -C ~/.cursor/plugins/local/catalyst-by-zoho fetch --tags
git -C ~/.cursor/plugins/local/catalyst-by-zoho checkout v2.2.0
```

In PowerShell, run this command to install the plugin.

```powershell
git clone --branch v2.2.0 https://github.com/catalystbyzoho/agent-skills.git "$HOME/.cursor/plugins/local/catalyst-by-zoho"
```

To update in PowerShell, use the new release tag.

```powershell
git -C "$HOME/.cursor/plugins/local/catalyst-by-zoho" fetch --tags
git -C "$HOME/.cursor/plugins/local/catalyst-by-zoho" checkout v2.2.0
```

The destination must be a real directory named `catalyst-by-zoho`. Restart Cursor, or run **Developer: Reload Window**. On Teams or Enterprise, a local plugin import must be allowed. Install the marketplace listing when it is available.

`npx skills add catalystbyzoho/agent-skills` installs the skills only. It does not install the plugin MCP server or the session hook.

## Skill Activation

Cursor loads these skills from the installed Catalyst by Zoho plugin. To verify:

1. Open Cursor in your Catalyst project directory
2. Open the Composer (Cmd+I / Ctrl+I)
3. Ask: "What Catalyst skills are available?"

## MCP Setup

The plugin starts on IN. Cursor does not expand variables in a plugin MCP server URL, and a plugin cannot ship a server switched off, so `platforms/cursor/.mcp.json` contains one server:

| Server name | MCP URL |
|-------------|---------|
| `zcatalyst` | `https://zcatalyst.zohomcp.in/mcp/message` |

If your account is in another data center, add your own server in `~/.cursor/mcp.json` under a different name, then turn off `zcatalyst` in **Cursor Settings → MCP**. Keep every server already in that file. Keep the new name different from `zcatalyst`. Use the URL for your DC:

| DC | Server name | MCP URL |
|----|-------------|---------|
| US | `zcatalyst-us` | `https://zcatalyst.zohomcp.com/mcp/message` |
| EU | `zcatalyst-eu` | `https://zcatalyst.zohomcp.eu/mcp/message` |
| AU | `zcatalyst-au` | `https://zcatalyst.zohomcp.com.au/mcp/message` |
| CA | `zcatalyst-ca` | `https://zcatalyst.zohomcp.ca/mcp/message` |
| SA | `zcatalyst-sa` | `https://zcatalyst.zohomcp.sa/mcp/message` |
| JP | `zcatalyst-jp` | `https://zcatalyst.zohomcp.jp/mcp/message` |
| UAE | `zcatalyst-uae` | `https://zcatalyst.zohomcp.ae/mcp/message` |

You can add the regional server from the terminal. This example switches to EU and keeps the servers already in `~/.cursor/mcp.json`:

```bash
node -e '
const fs = require("fs");
const os = require("os");
const path = require("path");
const file = path.join(os.homedir(), ".cursor", "mcp.json");
const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
data.mcpServers = data.mcpServers || {};
data.mcpServers["zcatalyst-eu"] = {
  type: "streamable-http",
  url: "https://zcatalyst.zohomcp.eu/mcp/message"
};
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
'
```

Or edit `~/.cursor/mcp.json` and add the server under `mcpServers`. If that object already has other servers, add the new server beside them:

```json
"zcatalyst-eu": {
  "type": "streamable-http",
  "url": "https://zcatalyst.zohomcp.eu/mcp/message"
}
```

Keep `zcatalyst` off after you add the other server, or the regional tool sets are duplicated. Cursor has no terminal command for that toggle.

To return to IN, turn the regional server off in **Cursor Settings → MCP**, turn `zcatalyst` back on, and click **Connect**. You can also remove the regional server from `~/.cursor/mcp.json`.

Never edit files under the Cursor plugin cache. Plugin updates overwrite them.

Both the Cursor desktop app and the `cursor` CLI use the same plugin: Cursor reads `.cursor-plugin/plugin.json` (falling back to `.claude-plugin/plugin.json`, then `plugin.json`), and the marketplace listing from `.cursor-plugin/marketplace.json` (falling back to `.claude-plugin/marketplace.json`).

**Authorize:** click **Connect** on the enabled server. The first MCP call opens a browser to log in with Zoho.

**Tool names:** Cursor exposes the `ZohoMCP_*` meta-tools (`getSchema`, `executeTool`, `listTools`, `getFeatures`). The `CatalystbyZoho_*` names are passed as `tool_name` to `ZohoMCP_executeTool`. Seeing `ZohoMCP_*` means MCP is connected.

To switch later, follow `skills/catalyst-zoho-mcp/references/dc-switching.md`.

A personal Zoho MCP URL is only needed for a custom server. Open the Zoho MCP console for your account data center, copy the Server URL the console shows, and put that URL in `~/.cursor/mcp.json`. Console hosts: US `https://mcp.zoho.com`, IN `https://mcp.zoho.in`, EU `https://mcp.zoho.eu`, AU `https://mcp.zoho.com.au`, CA `https://mcp.zohocloud.ca`, JP `https://mcp.zoho.jp`, SA `https://mcp.zoho.sa`, UAE `https://mcp.zoho.ae`.

## Pre-flight Checklist

Before asking Cursor to write Catalyst code, ensure:

- [ ] `catalyst login` has been run in your terminal
- [ ] `catalyst init` has been run in the project directory
- [ ] `.catalystrc` and `catalyst.json` exist at the project root
- [ ] Exactly one Catalyst MCP server is enabled, and it matches your account DC
- [ ] That server is authorized (`ZohoMCP_*` tools appear)

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Cursor writes files without a project | `.catalystrc` or `catalyst.json` missing | Run `catalyst login` then `catalyst init` |
| MCP not connecting | The DC's server is disabled or not authorized | Enable the server for your DC in Cursor Settings → MCP and click Connect |
| Empty org list or wrong org | The enabled server is for a different DC than the account | Add the matching server in `~/.cursor/mcp.json`, turn off `zcatalyst` if the account is not IN, and complete OAuth for that DC |
| Duplicate `ZohoMCP_*` tool sets | `zcatalyst` is still on after another DC server was added | Turn off `zcatalyst` in Cursor Settings → MCP and keep only the account's DC server |
| Other MCP servers disappeared after a DC switch | `~/.cursor/mcp.json` was replaced with only the new Catalyst server | Restore the previous servers and add the regional server beside them |
