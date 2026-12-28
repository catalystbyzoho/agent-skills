---
name: catalyst-basics
description: "Core Catalyst project setup — directory structure, environments, CLI commands, and all Catalyst IDs (Project ID, ZAID, Table ID, Segment ID, Org ID). Trigger on 'start a Catalyst project', 'what is .catalystrc', 'where do I find my Table ID', 'difference between Development and Production', 'security review', 'secure my app', 'harden my Catalyst app', 'is my app ready to go live', 'collaborator permissions', 'MFA for collaborators', or any Catalyst ID or CLI question."
metadata:
  version: "2.2.0"
---

> **⚠️ PRE-FLIGHT CHECK:** Before creating any project files, confirm that `.catalystrc` and
> `catalyst.json` exist in the project directory. If they don't:
> 1. Load `references/preflight.md` and follow it to resolve and confirm the org and project with the user.
> 2. Run `catalyst init --org <orgId> -p <projectId>` non-interactively (`-ni` on CLI 1.x, `--non-interactive` on 2.x).
> 3. **Never ask the user to run `catalyst init` interactively. Never create these files manually** — they are CLI-generated and must come from the CLI.

## How It Works

1. **MCP check first** — Before reading any local files, look for the `ZohoMCP_*` meta-tools. If available, use MCP to get resource IDs instead of asking the user, after the readiness gate in step 5 has confirmed the org and project.
2. **Account alignment check — do this before `catalyst init`** — MCP and CLI can be authenticated as different accounts. Before running `catalyst init --org <id>`, verify they match. On CLI 2.x run `catalyst status --json`; on CLI 1.x run `catalyst whoami`. Compare that account to the org returned by `CatalystbyZoho_List_All_Organizations` through `ZohoMCP_executeTool`. If they differ, run `catalyst login --force` to re-authenticate the CLI before proceeding.
3. **New to Catalyst?** — If the user is setting up Catalyst for the first time or asking "how do I start", load `references/quick-start.md` for the full walkthrough.
4. **Console navigation** — If the user asks how to find IDs, create tables, set permissions, or configure CORS in the console, load `references/console-ui-guide.md`.
5. **Pre-flight (before any project-mutating work, including `catalyst init`)** — Load `references/preflight.md` and follow it: it is the single readiness sequence (reconcile `.catalystrc` with MCP, or resolve and confirm the org and project with the user). Then confirm `.catalystrc` and `catalyst.json` exist; if missing, run `catalyst init` non-interactively with the confirmed IDs. Never use interactive `catalyst init`.
6. **Project structure** — Load `references/project-basics.md` for directory layout, `catalyst.json`, IDs, and dev-to-prod checklist.
7. **CLI questions** — Load `references/cli.md` for the exact command, flags, and safety rules.
8. **Security review / go-live** — If the user asks to secure, harden, or security-review the app, or is about to promote to Production, load `references/secure-practices.md` and check each item against the real project.
9. **Answer** — Provide the specific ID path or CLI command needed. Never ask the user to manually look up IDs when MCP is connected.

## Triggers

Use this skill for: "how do I start a Catalyst project", "what is .catalystrc", "where do I find my Table ID / ZAID / Segment ID / Project ID", "difference between Development and Production", "Catalyst project structure", "catalyst.json explained", `catalyst init`, `catalyst deploy`, `catalyst serve`, `catalyst login`, "how do I set up Catalyst with Claude", "how do I use Catalyst in Cursor", "how do I use Catalyst with GitHub Copilot", "which service should I use", "what Catalyst service for X", "secure my app", "security review", "is my app ready to go live", "harden my Catalyst app", "collaborator permissions", "MFA for collaborators", or any question about Catalyst IDs, environments, organizations, IDE setup, architecture decisions, or CLI subcommands.

## MCP Connection Check (Do This Before Anything Else)

**Before reading `.catalystrc`, asking the user for IDs, or doing anything project-related — check whether Zoho MCP tools are available in your tool list.**

Look for the `ZohoMCP_*` meta-tools (`ZohoMCP_getSchema`, `ZohoMCP_executeTool`, `ZohoMCP_listTools`, `ZohoMCP_getFeatures`). `CatalystbyZoho_*` names are `tool_name` values passed to `ZohoMCP_executeTool`, not visible tools.

**If the `ZohoMCP_*` meta-tools ARE available:**
- Follow `references/preflight.md` to resolve and confirm the org and project. Call `CatalystbyZoho_List_All_Organizations` and `CatalystbyZoho_List_All_Projects` through `ZohoMCP_executeTool` only as that gate directs.
- Use MCP tools to fetch table names, bucket names, ZAIDs, and all other project details directly — do NOT ask the user to copy-paste IDs from the console

**If MCP tools are NOT available:**
- Prompt the user to connect Zoho MCP before proceeding
- Guide them to: **VS Code → Settings → MCP** (or Claude Desktop `claude_desktop_config.json`) and add the Catalyst MCP server
- Fall back to reading `.catalystrc` and `catalyst.json` from the local project directory only as a last resort

> **Never ask the user to manually look up IDs from the console** if MCP is connected. Every project detail — org ID, project ID, table IDs, ZAIDs, bucket names — is retrievable via MCP tools. Asking the user to hunt for IDs when MCP is available wastes time and introduces copy-paste errors.

## References

Load the relevant reference file for detailed information:

| Reference | Contents |
|-----------|----------|
| `references/quick-start.md` | First-time setup — install CLI, `catalyst init`, find org/project IDs, add a function, serve locally, deploy, create a Data Store table, configure CORS/Authorized Domains |
| `references/console-ui-guide.md` | Console navigation — finding Project ID/ZAID/Table ID, creating tables with typed columns, enabling App User permissions (Scopes and Permissions), Authorized Domains + CORS toggle |
| `references/project-basics.md` | Project directory structure, `catalyst.json`, `.catalystrc`, `catalyst-config.json`, environments, dev-to-prod checklist, all Catalyst IDs (Project ID, ZAID, Table ID, Segment ID, etc.) |
| `references/cli.md` | Full CLI command reference — all subcommands with flags, Slate/AppSail non-interactive setup, `catalyst serve` port behavior, deploy scoping, safety rules, resource-first development order |
| `references/secure-practices.md` | Go-live security review — open defaults (function auth optional, shared Dev API key, Global tables, Public buckets, Public Signup), collaborators and MFA, org-wide integrations, secrets in env vars, runtime currency |
| `references/architecture.md` | Service selection guide — which Catalyst service to use for which pattern, typical stack combinations, DC availability table for regionally restricted services |
| `references/setup/claude-code.md` | Installing skills and connecting Zoho MCP in Claude Code (Claude Desktop) |
| `references/setup/cursor.md` | Installing the Catalyst plugin in Cursor; the plugin starts on `zcatalyst` |
| `references/setup/antigravity.md` | Installing the plugin, hooks, and connecting Zoho MCP in Google Antigravity |
| `references/setup/github-copilot.md` | Installing skills and connecting Zoho MCP in GitHub Copilot (VS Code) |
| `references/setup/vscode.md` | VS Code + GitHub Copilot Chat verification and troubleshooting |
| `references/setup/codex.md` | Installing the Catalyst plugin in Codex; `zcatalyst-in` is enabled by default |
| `references/preflight.md` | Workspace readiness gate — the single readiness sequence (org, project, `.catalystrc`) before working on a Catalyst project |

