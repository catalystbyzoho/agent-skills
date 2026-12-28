# Using Catalyst Skills with Codex

## Installation

```bash
codex plugin marketplace add catalystbyzoho/agent-skills --ref v2.2.0
codex plugin add catalyst-by-zoho@catalyst-by-zoho
```

See [setup-common.md](setup-common.md) for the project checklist.

## Skill Activation

Codex loads these skills from the installed Catalyst by Zoho plugin. To verify:

1. Open Codex in your Catalyst project directory.
2. Ask: "What Catalyst skills are available?"
3. Codex should list the Catalyst by Zoho skill index plus the focused Catalyst service skills.

## MCP Setup — Select a Data Center

Catalyst MCP is region-specific for compliance. The plugin bundles definitions for `US`, `EU`, `IN`, `AU`, `CA`, `SA`, `JP`, and `UAE`. `IN` is enabled by default and the others start disabled, so a fresh install connects to `IN` only. If your account is in another data center, switch to it.

| DC | Server name | MCP URL |
|----|-------------|---------|
| IN | `zcatalyst-in` | `https://zcatalyst.zohomcp.in/mcp/message` |
| US | `zcatalyst-us` | `https://zcatalyst.zohomcp.com/mcp/message` |
| EU | `zcatalyst-eu` | `https://zcatalyst.zohomcp.eu/mcp/message` |
| AU | `zcatalyst-au` | `https://zcatalyst.zohomcp.com.au/mcp/message` |
| CA | `zcatalyst-ca` | `https://zcatalyst.zohomcp.ca/mcp/message` |
| SA | `zcatalyst-sa` | `https://zcatalyst.zohomcp.sa/mcp/message` |
| JP | `zcatalyst-jp` | `https://zcatalyst.zohomcp.jp/mcp/message` |
| UAE | `zcatalyst-uae` | `https://zcatalyst.zohomcp.ae/mcp/message` |

1. Ask Codex: **"Switch Catalyst MCP to `<DC>`."**
2. Codex loads `catalyst-switch-dc`, shows the exact regional endpoint, and enables only that `zcatalyst-<dc>` server in `~/.codex/config.toml`.
3. Restart Codex. The current session keeps its old tool connection and must not be used for Catalyst MCP operations after a switch.
4. Complete the browser OAuth flow for the selected regional endpoint.
5. Confirm the `ZohoMCP_*` meta-tools (`ZohoMCP_getSchema`, `ZohoMCP_executeTool`, `ZohoMCP_listTools`, `ZohoMCP_getFeatures`) appear.

The `CatalystbyZoho_*` operations are not listed as tools. They are `tool_name` values passed to `ZohoMCP_executeTool`.

There is no environment variable and no plugin settings form for the data center in Codex. Switching DC means enabling one `zcatalyst-<dc>` server and disabling the rest in the plugin's `mcp_servers` policy in `~/.codex/config.toml`.

## Common Errors (Codex)

See `setup-common.md` for errors common to all clients. Codex-specific:

| Error | Cause | Fix |
|-------|-------|-----|
| Catalyst skills not appearing | Plugin not installed or the task was opened before installation | Install or update the Catalyst by Zoho plugin, then open a new Codex task |
| No Catalyst MCP DC selected | Every regional server was disabled in `~/.codex/config.toml` | Ask Codex to switch Catalyst MCP to the explicit account DC, then restart |
| Multiple Catalyst MCP DCs enabled | Conflicting plugin policy | Run `catalyst-switch-dc` again; it disables every region except the selected one |
| Duplicate `ZohoMCP_*` tool sets after upgrading | The former app-backed connection is still connected | Disconnect the legacy Catalyst app/connector in Codex settings, then restart |
| MCP tools not appearing | Codex was not restarted or regional OAuth is incomplete | Restart Codex, complete browser authorization, then verify the `ZohoMCP_*` tools |
