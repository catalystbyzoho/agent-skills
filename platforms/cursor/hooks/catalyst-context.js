#!/usr/bin/env node
/*
 * sessionStart hook — Catalyst workspace context bootstrap + prerequisite check.
 * Shared probe and workspace logic live in platforms/shared/session-context.js.
 * This adapter supplies Cursor MCP discovery, workspace_roots, and additional_context.
 */

const fs = require('fs');
const path = require('path');
const shared = require('../../shared/session-context.js');

function pluginRoot() {
  if (process.env.CURSOR_PLUGIN_ROOT) return process.env.CURSOR_PLUGIN_ROOT;
  const home = shared.homeDir();
  if (!home) return null;
  const local = path.join(home, '.cursor', 'plugins', 'local', 'catalyst-by-zoho');
  if (fs.existsSync(path.join(local, 'platforms', 'cursor', '.mcp.json')) || fs.existsSync(path.join(local, '.mcp.json'))) return local;
  return null;
}

function findCatalystMcp(projectRoot) {
  const seen = new Set();
  const candidates = [];
  const add = (dir, label) => {
    if (!dir) return;
    for (const name of ['.mcp.json', 'mcp.json', path.join('.cursor', 'mcp.json')]) {
      const p = path.isAbsolute(name) ? name : path.join(dir, name);
      if (seen.has(p)) continue;
      seen.add(p);
      candidates.push({ p, label });
    }
  };
  add(projectRoot, 'project');
  add(process.cwd(), 'cwd');
  const cursorRoot = pluginRoot();
  add(cursorRoot && path.join(cursorRoot, 'platforms', 'cursor'), 'plugin');
  add(cursorRoot, 'plugin');

  for (const { p, label } of candidates) {
    const cfg = shared.readJsonSafe(p);
    const servers = cfg && cfg.mcpServers;
    if (!servers || typeof servers !== 'object') continue;
    const key = Object.keys(servers).find((k) => /catalyst/i.test(k));
    if (key) {
      return { found: true, source: label, dc: shared.dcLabelFromHost(servers[key] && servers[key].url) };
    }
  }
  return { found: false };
}

function mcpLines(mcp) {
  if (mcp.found) {
    return [
      `MCP: a zcatalyst server is configured (data center seen first: ${mcp.dc}, via ${mcp.source} .mcp.json; the plugin starts on zcatalyst). Another data center adds a differently named server in ~/.cursor/mcp.json, then turns zcatalyst off in Cursor Settings → MCP and completes Connect. Endpoints are data-center-specific — if MCP calls fail with region/auth errors the account's DC may differ from this endpoint; guide the user to the switch-dc command or skills/catalyst-zoho-mcp/references/dc-switching.md. This hook does NOT verify live MCP connectivity or authentication: before the first MCP resource operation confirm the ZohoMCP_* meta-tools (ZohoMCP_getSchema, ZohoMCP_executeTool, ZohoMCP_listTools, ZohoMCP_getFeatures) are present in the tool list — that is the connectivity signal; the CatalystbyZoho_* names are tool_name values passed to ZohoMCP_executeTool, never visible tools. Expect a one-time authentication on the first call via Cursor Settings → MCP → Connect.`,
    ];
  }
  return [
    'MCP: no zcatalyst server was found in the .mcp.json files this hook can see (project or plugin). This is NOT authoritative — it may be configured in Cursor Settings → MCP. Before any MCP resource operation, confirm the ZohoMCP_* meta-tools (ZohoMCP_getSchema, ZohoMCP_executeTool, ZohoMCP_listTools, ZohoMCP_getFeatures) are present in the tool list — that is the connectivity signal; the CatalystbyZoho_* names are tool_name values passed to ZohoMCP_executeTool, never visible tools. If the meta-tools are absent, guide the user through MCP setup (catalyst-zoho-mcp skill / Cursor Settings → MCP → Connect). Authentication is established lazily on the first MCP call.',
  ];
}

try {
  shared.runSessionHook({
    issueKey: 'agent',
    searchDirs: (hookInput) => {
      const workspaceRoots = Array.isArray(hookInput && hookInput.workspace_roots)
        ? hookInput.workspace_roots
        : [];
      return [...workspaceRoots, process.env.CURSOR_PROJECT_DIR, process.cwd()];
    },
    findCatalystMcp,
    mcpLines,
    emit(result) {
      const contextParts = [result.banner];
      if (result.issues.length > 0) {
        contextParts.push('', 'Catalyst prerequisite check (also tell the user):');
        for (const i of result.blockers) contextParts.push(`  ✗ ${i.user}`);
        for (const i of result.warns) contextParts.push(`  ⚠ ${i.user}`);
      }
      contextParts.push('', ...result.lines);
      process.stdout.write(JSON.stringify({ additional_context: contextParts.join('\n') }));
    },
  });
} catch (e) {
  // never let a hook error disrupt session startup
}
process.exit(0);
