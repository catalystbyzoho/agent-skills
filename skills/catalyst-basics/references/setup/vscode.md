# Using Catalyst Skills with VS Code + GitHub Copilot Chat

## Installation

```bash
copilot plugin marketplace add catalystbyzoho/agent-skills
copilot plugin install catalyst-by-zoho@catalyst-by-zoho
```

Alternatively, add `catalystbyzoho/agent-skills` in the VS Code plugin marketplace and install `catalyst-by-zoho`. See [setup-common.md](setup-common.md) for the project checklist.

## Skill Activation

The Catalyst by Zoho GitHub Copilot plugin registers its bundled skills automatically. To verify:

1. Open VS Code in your Catalyst project directory
2. Open **GitHub Copilot Chat** (Ctrl+Alt+I / Cmd+Alt+I) and switch to **Agent** mode
3. Ask: "What Catalyst skills are available?"

You should see routing from `catalyst-by-zoho` and the specialized service skills.

## MCP Setup — Confirm the plugin server

The plugin starts on IN (`https://zcatalyst.zohomcp.in/mcp/message`). You normally do **not** need a project-level MCP file.

If the account is in another data center, disable `zcatalyst` and add a regional server under a different name. See `../../../catalyst-zoho-mcp/references/dc-switching.md`.

Confirm MCP is active: open GitHub Copilot Chat in agent mode and check that `ZohoMCP_*` meta-tools appear in the available tools list, or run **Command Palette** (Ctrl+Shift+P / Cmd+Shift+P) → **MCP: List Servers** and verify `zcatalyst` shows as connected.

## Common Errors (VS Code)

See `setup-common.md` for errors common to setup. VS Code-specific:

| Error | Cause | Fix |
|-------|-------|-----|
| MCP not connecting | Plugin not installed or OAuth incomplete | Install the plugin, then Command Palette → **MCP: List Servers** → `zcatalyst` → Connect |
| MCP shows needs authentication | Token expired or DC mismatch | Re-authorize via Command Palette → **MCP: List Servers** → Connect; if region errors persist, update the URL in `.vscode/mcp.json` (see `../../../catalyst-zoho-mcp/references/dc-switching.md`) |
| Skills not listed | Plugin not loaded | Confirm the plugin is installed and enabled; reload VS Code window (Command Palette → **Developer: Reload Window**) |
| No `ZohoMCP_*` tools visible | Copilot Chat not in Agent mode | Switch GitHub Copilot Chat to **Agent** mode — skills and MCP tools are only available in agent mode |
