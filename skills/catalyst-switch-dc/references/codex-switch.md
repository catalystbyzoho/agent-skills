# Codex Data Center Selection

Codex-only procedure. The plugin ships one `zcatalyst-<dc>` MCP server per data center. `zcatalyst-in` is enabled by default and the other seven start disabled.

## Safety Rules

- Catalyst MCP endpoints are region-specific for compliance. Never infer a DC from the user's location, project name, previous session, or available account data.
- Require the user to explicitly choose one of: `US`, `EU`, `IN`, `AU`, `CA`, `SA`, `JP`, `UAE`.
- Show the exact endpoint before applying the change.
- Do not edit the installed plugin's `.mcp.json` or `~/.codex/plugins/`; plugin updates overwrite them.
- Do not edit OAuth credentials.
- After changing the configuration, make no further `ZohoMCP_*` calls in the current session. The old connection remains active until Codex restarts.

## Procedure

1. If the user did not specify a supported DC, ask them to choose one. A fresh install already uses `IN`; do not switch unless the user named a DC.
2. State the matching server name and endpoint from the DC table in `../../catalyst-zoho-mcp/references/dc-switching.md`.
3. Run `codex plugin list --json` and find the enabled entry whose `name` is `catalyst-by-zoho`. Use its plugin id (`name@marketplace`) as `<plugin-id>`. If more than one enabled entry matches, ask which installation to configure.
4. In `~/.codex/config.toml`, set the plugin policy so only the chosen server is enabled. Preserve unrelated settings. For each DC server write:

   ```toml
   [plugins."<plugin-id>".mcp_servers.zcatalyst-<dc>]
   enabled = true
   ```

   and set `enabled = false` on every other `zcatalyst-*` server for that plugin. UAE uses `zcatalyst-uae`.
5. Report the selected DC and endpoint. Tell the user to restart Codex and complete the browser OAuth flow for that regional endpoint.
6. Stop. Do not perform any Catalyst MCP operation until a new session confirms that exactly one regional server is enabled and the `ZohoMCP_*` meta-tools are available.

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `codex plugin list` shows no `catalyst-by-zoho` entry | The plugin is not installed or is disabled | Install and enable it, then rerun the switch |
| More than one enabled installation reported | Several marketplaces provide the plugin | Configure the installation the user chose |
| Empty org list or wrong org | The enabled server is for a different DC than the account | Enable only the server for the account's DC, restart, and re-authorize |
| Multiple `zcatalyst-*` servers enabled | Conflicting plugin policy | Enable exactly one regional server and disable the rest |
| Old region still answers | Codex has not restarted | Restart Codex and complete OAuth for the new endpoint |
| A leftover `zcatalyst` server from the earlier template layout | The plugin was upgraded from the single URL-template server | Remove the plugin, delete stale `[plugins."catalyst-by-zoho@..."].mcp_servers` entries from `~/.codex/config.toml`, and reinstall |
