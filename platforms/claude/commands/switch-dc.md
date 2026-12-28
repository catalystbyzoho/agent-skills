---
description: Switch the Catalyst by Zoho MCP server to a specified data center
argument-hint: "<US|EU|IN|AU|CA|SA|JP|UAE>"
---

Switch the Catalyst by Zoho MCP server to the data center specified in `$ARGUMENTS`.

Follow `skills/catalyst-zoho-mcp/references/dc-switching.md` as the canonical procedure (DC table, shared steps, and the Claude Code section).

1. Normalize the requested data center to `US`, `EU`, `IN`, `AU`, `CA`, `SA`, `JP`, or `UAE`. If none was supplied, ask the user to choose; never guess. Reject unsupported values.
2. Resolve the DC's domain (`in`, `com`, `eu`, `com.au`, `ca`, `sa`, `jp`, `ae`) and URL from the reference's DC table.
3. Guide the user through the Claude Code step in the reference. The plugin ships one `zcatalyst` server whose URL follows the plugin's `dc_domain` setting; switching means changing that setting. Do not edit files under the client's plugin cache.
4. Report the selected data center, domain and URL.
5. Tell the user to complete the browser login for the new data center. Do not call `ZohoMCP_*` tools until they are available again.
