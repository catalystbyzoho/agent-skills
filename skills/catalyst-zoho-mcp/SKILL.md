---
name: catalyst-zoho-mcp
description: "Catalyst Zoho MCP — manage Catalyst infrastructure (tables, buckets, cache) via CatalystbyZoho_* MCP tools using natural language. Trigger on 'Zoho MCP', 'MCP tools', 'catalyst MCP', 'CatalystbyZoho', 'create table with AI', 'MCP setup', 'MCP config', 'global MCP server', 'infrastructure as conversation', 'MCP first', 'avoid Catalyst console', or 'use MCP instead of console'."
compatibility: "Requires an MCP-capable AI host: Claude Desktop, VS Code with GitHub Copilot, or Cursor."
metadata:
  version: "2.3.0"
---

## How It Works

1. **Check if MCP is connected** — Look for the `ZohoMCP_*` meta-tools (`ZohoMCP_getSchema`, `ZohoMCP_executeTool`, `ZohoMCP_listTools`, `ZohoMCP_getFeatures`) in your tool list. `CatalystbyZoho_*` names are not tools; they are `tool_name` values passed to `ZohoMCP_executeTool`.

2. **MCP NOT connected — HARD STOP.**
   Do NOT write any code, create any files, or call any SDK.
   Ask the user which setup path they prefer, then load `references/zoho-mcp.md` and follow only that path.
   Do not proceed to step 3 until the user confirms the `ZohoMCP_*` meta-tools are visible in their client.

   > **To work with Catalyst via MCP, choose your setup path:**
   >
   > **Option A — Global MCP Server** *(recommended)*
  > Add your DC-specific URL to your AI client config, authorize once via browser, done. No console needed.
  > US: `https://zcatalyst.zohomcp.com/mcp/message`, EU: `https://zcatalyst.zohomcp.eu/mcp/message`, IN: `https://zcatalyst.zohomcp.in/mcp/message`, AU: `https://zcatalyst.zohomcp.com.au/mcp/message`, CA: `https://zcatalyst.zohomcp.ca/mcp/message`, SA: `https://zcatalyst.zohomcp.sa/mcp/message`, JP: `https://zcatalyst.zohomcp.jp/mcp/message`, UAE: `https://zcatalyst.zohomcp.ae/mcp/message`.
   >
   > **Option B — Personal MCP Server** *(custom/team setup)*
   > Create your own server in the Zoho MCP console for your data center (US mcp.zoho.com, IN mcp.zoho.in, EU mcp.zoho.eu, AU mcp.zoho.com.au, CA mcp.zohocloud.ca, JP mcp.zoho.jp, SA mcp.zoho.sa, UAE mcp.zoho.ae), select tools, and copy the personal URL the console shows.
   >
   > *Which would you prefer?*

3. **Pre-flight sequence** — In order:
   - **Confirm DC first.** Wrong DC = empty org list. Use `/catalyst-by-zoho:switch-dc` to switch data centers if `CatalystbyZoho_List_All_Organizations` returns empty or the wrong org.
   - Follow the readiness gate in `../catalyst-basics/references/preflight.md` before any other MCP tool call: when `.catalystrc` exists, reconcile it with `CatalystbyZoho_Get_Project_By_Id`; otherwise list organizations and projects (via `ZohoMCP_executeTool`) and confirm the choice with the user, even when only one exists.
4. **Load `references/zoho-mcp.md`** — for the full tool catalog, execution flow, and common error fixes.
5. **If the query involves DataStore** (create table, add columns, query data) — also load `references/mcp-datastore.md`.
6. **Answer** — Call the appropriate `CatalystbyZoho_*` operation through `ZohoMCP_executeTool`. Show the user what tool was called and what it returned.

## Triggers

Use this skill for: "Zoho MCP", "MCP tools", "catalyst MCP", "create table with AI", "MCP DataStore", "MCP Cache", "MCP Stratus", `zoho-mcp-server`, "MCP setup", "MCP config", "global MCP server", "infrastructure as conversation", "Claude MCP Catalyst", "MCP tool error", "MCP not connecting", "use AI to create database table", or `CatalystbyZoho_` tool.

## References

| Reference | Load when the query is about… |
|-----------|-------------------------------|
| `references/zoho-mcp.md` | Global MCP server setup (all 3 clients), all available CatalystbyZoho_* tools, execution flow, org→project pre-flight sequence, common MCP errors |
| `references/mcp-datastore.md` | Creating tables/columns via MCP, DataStore column types, batch column creation, data type constraints |
