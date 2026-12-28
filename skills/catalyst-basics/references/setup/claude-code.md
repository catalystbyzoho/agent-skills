# Using Catalyst Skills with Claude Code

## Installation

```
/plugin marketplace add catalystbyzoho/agent-skills#v2.2.0
/plugin install catalyst-by-zoho@catalyst-by-zoho
```

## Skill Activation

Open Claude Code in your Catalyst project and ask "What Catalyst skills are available?"

## Where the data center setting lives

Installed as a plugin, the server URL is `https://zcatalyst.zohomcp.${user_config.dc_domain}/mcp/message` and the domain comes from the plugin's **Catalyst data center** setting (`userConfig.dc_domain` in `.claude-plugin/plugin.json`, default `in`). The same value reaches the session hook as `CLAUDE_PLUGIN_OPTION_DC_DOMAIN`.

To change it, run `/plugin configure catalyst-by-zoho@catalyst-by-zoho` in Claude Code.

After saving, restart Claude. Confirm MCP is connected by looking for the `ZohoMCP_*` meta-tools in the tool list. `CatalystbyZoho_*` operations are not listed; they are invoked through `ZohoMCP_executeTool`.

## Pre-flight Checklist

Before asking Claude to write Catalyst code, ensure:

- [ ] `catalyst login` has been run in your terminal
- [ ] `catalyst init` has been run in the project directory
- [ ] `.catalystrc` and `catalyst.json` exist at the project root
- [ ] Zoho MCP is connected and the `ZohoMCP_*` meta-tools appear in Claude (required for project-mutating work)

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Claude writes files without a project | `.catalystrc` or `catalyst.json` missing | Run `catalyst login` then `catalyst init` |
| MCP tools not appearing | MCP config not saved or Claude not restarted | Save config and fully restart Claude |
| Wrong project context | Multiple projects in `.catalystrc` | Run `catalyst project use <project-name>` first (CLI 1.x: `project:use`) |
