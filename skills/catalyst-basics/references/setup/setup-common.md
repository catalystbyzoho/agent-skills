# Catalyst Skills — Common Setup Steps

## Installation

Use the plugin install commands for [Claude Code](claude-code.md), [Codex](codex.md), [Copilot](github-copilot.md), [VS Code](vscode.md), [Cursor](cursor.md) or [Antigravity](antigravity.md). Each plugin includes its MCP configuration. For a custom server, see [Personal MCP Server](../../../catalyst-zoho-mcp/references/zoho-mcp.md#setup--personal-mcp-server).

## Pre-flight Checklist

Before asking your AI assistant to write Catalyst code, ensure:

- [ ] On CLI 2.x, run `catalyst login --dc <dc> --non-interactive`, approve the returned URL, then run `catalyst login --complete`.
- [ ] `catalyst init --org <orgId> -p <projectId> --non-interactive` has been run in the project directory. On `CONSENT_REQUIRED`, ask the user before retrying with `--yes`.
- [ ] `.catalystrc` and `catalyst.json` exist at the project root
- [ ] Zoho MCP is connected and the `ZohoMCP_*` meta-tools appear in your assistant (the `CatalystbyZoho_*` operations are invoked via `ZohoMCP_executeTool`, not shown as tools). This is required for project-mutating work: the readiness gate in `../preflight.md` stops scaffolding and CLI commands until the meta-tools are present

## Common Errors (all IDEs)

| Error | Cause | Fix |
|-------|-------|-----|
| AI writes files without a project | `.catalystrc` or `catalyst.json` missing | Complete the login and initialization steps above |
| Wrong project context | Multiple projects in `.catalystrc` | Run `catalyst project use <project-name> --non-interactive` first |

Your IDE-specific setup file lists errors unique to that client.
