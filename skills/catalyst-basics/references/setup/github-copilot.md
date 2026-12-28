# Using Catalyst Skills with GitHub Copilot (VS Code)

## Installation

```bash
copilot plugin marketplace add catalystbyzoho/agent-skills
copilot plugin install catalyst-by-zoho@catalyst-by-zoho
```

For installation and verification in VS Code, see [vscode.md](vscode.md).

## MCP Setup

The plugin starts on IN (`https://zcatalyst.zohomcp.in/mcp/message`). If your account is in another data center, disable `zcatalyst` and add a server under a different name, using the URL from `../../../catalyst-zoho-mcp/references/dc-switching.md`. For example, to switch from IN to EU in Copilot CLI, run the following commands.

```bash
copilot mcp disable zcatalyst
copilot mcp add --transport http zcatalyst-eu https://zcatalyst.zohomcp.eu/mcp/message
```

If a regional server is already enabled, disable it first. To return to IN, disable that server and run `copilot mcp enable zcatalyst`.

In VS Code, disable the plugin `zcatalyst` server and add the regional server under another name. Then start the server and complete the browser login.

## Pre-flight Checklist

Before asking Copilot to write Catalyst code, ensure:

- [ ] `catalyst login` has been run in your terminal
- [ ] `catalyst init` has been run in the project directory
- [ ] `.catalystrc` and `catalyst.json` exist at the project root
- [ ] `copilot mcp list` shows exactly one enabled Catalyst server for your data center

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Copilot writes files without a project | `.catalystrc` or `catalyst.json` missing | Run `catalyst login` then `catalyst init` |
| `ZohoMCP_*` meta-tools missing | Wrong server or incomplete login | Check the enabled server and complete authorization |
| Wrong environment targeted | Zoho MCP defaults to Development | The MCP server targets Development by default — switch explicitly in the Zoho MCP console if needed |
