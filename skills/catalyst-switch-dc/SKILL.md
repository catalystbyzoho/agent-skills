---
name: catalyst-switch-dc
description: "Select or change the regional Catalyst Zoho MCP endpoint (data center). Codex enables one zcatalyst-<dc> server; other clients follow dc-switching.md. Trigger on 'switch Catalyst DC', 'change MCP region', 'connect to IN DC', 'use EU data center', or 'configure Catalyst MCP region'."
metadata:
  version: "2.0.0"
---

## How It Works

1. **Check the client first.** The Codex procedure applies to Codex only. In Claude Code, Cursor, GitHub Copilot, or Antigravity, never run `codex` commands or touch `~/.codex/`.
2. **Not in Codex** - load `../catalyst-zoho-mcp/references/dc-switching.md` for the DC table and the steps for the current client. Claude Code ships one `zcatalyst` server driven by the `dc_domain` setting. GitHub Copilot starts on IN; another data center disables `zcatalyst` and adds a server under a different name. Antigravity ships one `zcatalyst` server driven by the `DC_DOMAIN` plugin variable. Cursor starts on `zcatalyst`; another data center adds a differently named server in `~/.cursor/mcp.json`, then turns `zcatalyst` off in Cursor Settings → MCP and completes Connect. Prefer the client's `switch-dc` command when it has one.
3. **In Codex** - load `references/codex-switch.md` and follow it exactly.
4. **Never infer a DC** from the user's location, project name or earlier session; require an explicit choice of `US`, `EU`, `IN`, `AU`, `CA`, `SA`, `JP` or `UAE`, and show the endpoint before applying it.

## Triggers

Use this skill for: "switch Catalyst DC", "change MCP region", "connect to IN DC", "use EU data center", "configure Catalyst MCP region", or "wrong data center".

## References

| Reference | Load when the query is about... |
|-----------|---------------------------------|
| `references/codex-switch.md` | Choosing or changing the enabled `zcatalyst-<dc>` server in Codex: safety rules, config.toml policy, errors |
| `../catalyst-zoho-mcp/references/dc-switching.md` | The DC and endpoint table, and switching steps for every other client |
