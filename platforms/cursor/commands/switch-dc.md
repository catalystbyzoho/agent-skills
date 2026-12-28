---
description: Switch the Catalyst by Zoho MCP server to a specified data center
argument-hint: "[US|EU|IN|AU|CA|SA|JP|UAE]"
---

Switch the Catalyst by Zoho MCP server to the data center specified in `$ARGUMENTS`.

Follow `skills/catalyst-zoho-mcp/references/dc-switching.md` as the canonical procedure (DC table, shared steps, and the Cursor section).

1. Normalize the requested data center to `US`, `EU`, `IN`, `AU`, `CA`, `SA`, `JP`, or `UAE`. If none was supplied, ask the user to choose; never guess. Reject unsupported values.
2. Resolve the URL from the reference's DC table. The plugin server is `zcatalyst`.
3. Guide the user through the Cursor step in the reference. The plugin starts on IN. Switching to another data center means adding a server under a different name in `~/.cursor/mcp.json`, keeping every server already in that file, then turning off `zcatalyst` in Cursor Settings → MCP and completing Connect. The user can add the regional server from the terminal. Cursor has no terminal command to turn the plugin server off. Returning to IN turns the regional server off and turns `zcatalyst` back on. Do not edit files under the client's plugin cache.
4. Report the selected data center, server name and URL.
5. Tell the user to complete the browser login for the new data center. Do not call `ZohoMCP_*` tools until they are available again.
