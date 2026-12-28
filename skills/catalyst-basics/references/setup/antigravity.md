# Using Catalyst Skills with Google Antigravity

## Installation

```bash
git clone --branch v2.2.0 https://github.com/catalystbyzoho/agent-skills.git
cd agent-skills
agy plugin install .
```

Restart the Antigravity session after installing. The plugin ships skills, the `catalyst-reviewer` agent (`agents/`), the always-on rules (`rules/AGENTS.md`, generated from `CATALYST.md`), two hooks (`hooks.json`, scripts in `platforms/antigravity/hooks/`) and the Zoho MCP server (`mcp_config.json`, generated). Antigravity only loads these from the plugin root, so they are not under `platforms/`.

## Skill Activation

Skills load from `skills/`. To verify, open Antigravity in your Catalyst project and ask: "What Catalyst skills are available?"

## Hooks

| Hook | Event | Purpose |
|------|-------|---------|
| `catalyst-session-start` | `SessionStart` | Reads `.catalystrc`, injects project/environment context and MCP guidance (only in Catalyst projects) |
| `catalyst-guard` | `PreToolUse` (`run_command`) | Asks before running Catalyst commands unless every invocation is a known read or supported preview |

## MCP Setup

The plugin's `mcp_config.json` defines one Zoho MCP server, `zcatalyst`, whose URL is `https://zcatalyst.zohomcp.${DC_DOMAIN}/mcp/message`. `DC_DOMAIN` is a plugin MCP variable: `agy plugin install` leaves the plugin disabled until you open `/plugin`, turn it on and enter the domain for your data center.

| DC | `DC_DOMAIN` |
|----|-------------|
| IN | `in` |
| US | `com` |
| EU | `eu` |
| AU | `com.au` |
| CA | `ca` |
| SA | `sa` |
| JP | `jp` |
| UAE | `ae` |

**Choose a data center:** enter the domain from the table when `/plugin` asks. The variable has no default and is not read from OS environment variables. To change DC later, edit the value in `/plugin` (or the **Plugins** page in the Antigravity App) and restart the session.

`agy plugin validate .` reports this as an expected warning: `mcp_config.json: server "zcatalyst" declares variables, so the plugin is off until the user fills them in`. The CLI and the Antigravity IDE app install the same plugin and share the same variable prompt.

**Authorize:** the first MCP call opens a browser to log in with Zoho (one time). Plugin servers don't appear in `agy mcp list`.

**Tool names:** Antigravity exposes the `ZohoMCP_*` meta-tools (`getSchema`, `executeTool`, `listTools`, `getFeatures`). The `CatalystbyZoho_*` names are passed as `tool_name` to `ZohoMCP_executeTool`. Seeing `ZohoMCP_*` means MCP is connected.

## Pre-flight Checklist

- [ ] `catalyst login` has been run in your terminal (for unattended CLI 2.x login, see [setup-common.md](setup-common.md))
- [ ] `catalyst init` has been run in the project directory
- [ ] `.catalystrc` and `catalyst.json` exist at the project root
- [ ] `agy plugin list` shows `catalyst-by-zoho` installed
- [ ] `DC_DOMAIN` is set for your DC in `/plugin`, the plugin is enabled, and the server is authorized (`ZohoMCP_*` tools appear)

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Agent uses the Catalyst CLI instead of MCP | MCP not authorized or `DC_DOMAIN` wrong | Fix `DC_DOMAIN` in `/plugin`, authorize, restart session |
| Region/auth errors from MCP | Account DC differs from `DC_DOMAIN` | Set `DC_DOMAIN` to your DC's domain in `/plugin` |
| Plugin shows disabled after install | MCP variables not yet filled | Open `/plugin`, turn the plugin on and enter `DC_DOMAIN` |
| No session context injected | `.catalystrc` missing | Run `catalyst login` then `catalyst init` |
| Hooks not firing | Plugin not reinstalled after edits | Run `agy plugin install .` and restart |
