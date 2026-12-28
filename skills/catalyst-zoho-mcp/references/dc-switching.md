## DC Switching — Catalyst Zoho MCP

Use this reference when the user wants to switch the Catalyst MCP server to a different data center.

---

## DC URL Map

Codex ships one server per DC, so its server name carries the DC suffix. Cursor and GitHub Copilot start on `zcatalyst`; another data center turns that server off and adds a server named `zcatalyst-<dc>`. Every other client ships a single server named `zcatalyst`.

| DC | Region | Codex / other-DC Cursor server name | MCP URL |
|----|--------|----------------------------|---------|
| US | United States | `zcatalyst-us` | `https://zcatalyst.zohomcp.com/mcp/message` |
| EU | Europe | `zcatalyst-eu` | `https://zcatalyst.zohomcp.eu/mcp/message` |
| IN | India | `zcatalyst-in` | `https://zcatalyst.zohomcp.in/mcp/message` |
| AU | Australia | `zcatalyst-au` | `https://zcatalyst.zohomcp.com.au/mcp/message` |
| CA | Canada | `zcatalyst-ca` | `https://zcatalyst.zohomcp.ca/mcp/message` |
| SA | Saudi Arabia | `zcatalyst-sa` | `https://zcatalyst.zohomcp.sa/mcp/message` |
| JP | Japan | `zcatalyst-jp` | `https://zcatalyst.zohomcp.jp/mcp/message` |
| UAE | United Arab Emirates | `zcatalyst-uae` | `https://zcatalyst.zohomcp.ae/mcp/message` |

---

## How Switching Works

Cursor starts on IN (`zcatalyst`, `https://zcatalyst.zohomcp.in/mcp/message`). Cursor does not expand variables in `url`, and a plugin cannot ship a server switched off, so the plugin lists only that IN server. Another data center adds a server under a different name in `~/.cursor/mcp.json`, then turns `zcatalyst` off in **Cursor Settings → MCP**. Codex ships eight literal servers in `platforms/codex/.mcp.json`, with `zcatalyst-in` enabled and the other seven disabled. Switching Codex DC means enabling the matching server and disabling the rest in `~/.codex/config.toml`. Claude Code ships one `zcatalyst` server whose host comes from the plugin's `dc_domain` setting. GitHub Copilot starts on IN; another data center disables `zcatalyst` and adds a server under a different name. Antigravity ships one `zcatalyst` server whose host comes from the `DC_DOMAIN` plugin variable. Never edit files under the client's plugin cache, because plugin updates overwrite them.

1. Resolve the DC. Valid values: US, EU, IN, AU, CA, SA, JP, UAE (case-insensitive). If the user did not name one, ask; never infer it from location or a previous session. Reject unsupported values.
2. State the server name and URL from the table above.
3. Apply the client-specific step below.
4. Tell the user to complete the browser login for the new DC (see the last section).
5. Make no `ZohoMCP_*` calls until the new DC's meta-tools are available.

---

## Claude Code

Open `/config` (or the plugin's settings from `/plugin`) and set **Catalyst data center** (`dc_domain`) to the DC's domain: `in`, `com` (US), `eu`, `com.au` (AU), `ca`, `sa`, `jp` or `ae` (UAE). The single `zcatalyst` server then points to `https://zcatalyst.zohomcp.<domain>/mcp/message`. The value is stored in the user's settings and survives plugin updates. Run `/reload-plugins` (or restart Claude Code), then authenticate with `/mcp` when prompted.

---

## Cursor

The plugin starts on IN (`zcatalyst`, `https://zcatalyst.zohomcp.in/mcp/message`). An IN account uses that server as-is. Click **Connect** in **Cursor Settings → MCP** and complete OAuth.

If the account is in another data center:

1. Add a server in `~/.cursor/mcp.json` under a different name, using the matching URL from the table. Keep every server already in that file. Keep the new name different from `zcatalyst`.
2. Turn off plugin `zcatalyst` in **Cursor Settings → MCP**. Cursor has no terminal command for that toggle.
3. Keep exactly one Catalyst server enabled.
4. Click **Connect** on the regional server and complete OAuth for the new DC.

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

If `~/.cursor/mcp.json` does not exist yet, create it with only the new server:

```json
{
  "mcpServers": {
    "zcatalyst-eu": {
      "type": "streamable-http",
      "url": "https://zcatalyst.zohomcp.eu/mcp/message"
    }
  }
}
```

To return to IN, turn the regional server off in **Cursor Settings → MCP**, turn `zcatalyst` back on, and click **Connect**. You can also remove the regional server from `~/.cursor/mcp.json`.

To switch from one non-IN data center to another, turn off the current regional server, add or enable the new regional server, keep `zcatalyst` off, and complete OAuth for the new DC.

Never edit files under the Cursor plugin cache. Plugin updates overwrite them.

---

## GitHub Copilot

The plugin starts on IN (`https://zcatalyst.zohomcp.in/mcp/message`). If the account is in another data center, disable `zcatalyst` and add a server under a different name, using the matching URL from the table. Keep the new name different from `zcatalyst`:

```bash
copilot mcp disable zcatalyst
copilot mcp add --transport http zcatalyst-eu https://zcatalyst.zohomcp.eu/mcp/message
```

Check `copilot mcp list` before switching. To move from EU to US, run `copilot mcp disable zcatalyst-eu` first. Then add the US server or run `copilot mcp enable zcatalyst-us` if it already exists. To return to IN, disable the current regional server and run `copilot mcp enable zcatalyst`. Check that only one Catalyst server is enabled.

In VS Code, disable the plugin `zcatalyst` server and add the regional server under another name. Then complete the browser login for the new DC.

---

## Antigravity

The single `zcatalyst` server (shown as `catalyst-by-zoho_zcatalyst`) uses `https://zcatalyst.zohomcp.${DC_DOMAIN}/mcp/message`. `DC_DOMAIN` is a plugin variable with no default, so the plugin stays off until it is set. Open `/plugin`, select Catalyst by Zoho, set `DC_DOMAIN` to the DC's domain (`in`, `com` for US, `eu`, `com.au` for AU, `ca`, `sa`, `jp` or `ae` for UAE), enable the plugin, then restart the session and complete OAuth for the new DC. To switch later, change the same variable.

---

## Codex

Load the `catalyst-switch-dc` skill. It enables exactly one regional server through plugin-scoped policy in `~/.codex/config.toml`. Do not edit the plugin's `.mcp.json`. Restart Codex afterwards so the tool list is rebuilt.

---

## Clients Without Plugin Support (Claude Desktop, manual setup)

Add a single `zcatalyst` server with the DC's URL in the client's own MCP config, or change its `url` to the new DC's URL, then restart the client:

- Claude Desktop: `claude_desktop_config.json` under `mcpServers`
- Cursor project override: `.cursor/mcp.json` under `mcpServers`
- VS Code project override: `.vscode/mcp.json` under `servers`

---

## What to Tell the User After Switching

- The active DC is now `<new-dc>` (server `zcatalyst-<dc>` in Codex, and in Cursor or Copilot after a switch away from IN; `zcatalyst` on a fresh Cursor or Copilot install, and on the other clients).
- You'll be prompted to log in to your Zoho account for the new DC. This is expected.
- Your session on the old DC is not affected.
- Until authentication completes, only `authenticate` and `complete_authentication` tools will be visible.

---

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Empty org list or wrong org after switching (Cursor) | The plugin `zcatalyst` server is still on, or the user server reused the name `zcatalyst` | Add the regional server under a different name in `~/.cursor/mcp.json`, turn off `zcatalyst` in Cursor Settings → MCP, and complete OAuth for that DC |
| Other MCP servers disappeared after a Cursor DC switch | `~/.cursor/mcp.json` was replaced with only the new Catalyst server | Restore the previous servers and add the regional server beside them |
| Empty org list or wrong org after switching (Codex) | More than one `zcatalyst-*` server is enabled, or the wrong DC is enabled | Enable only the server for the account's DC and disable the rest |
| Empty org list or wrong org after switching (GitHub Copilot) | The plugin `zcatalyst` server is still on, or the user server reused the name `zcatalyst` | Disable `zcatalyst`, add the regional server under a different name, and complete OAuth for that DC |
| Empty org list or wrong org after switching (other clients) | `DC_DOMAIN` or the plugin DC setting does not match the account DC | Set `DC_DOMAIN` or the client's DC setting to the account's domain, restart the client, and complete OAuth for that DC |
| Only `authenticate` tool visible after switch | Not yet authorized on the new DC | Complete the browser login flow for that server |
| Switch has no effect | Client has not refreshed its tool list | Restart or reload the client |
