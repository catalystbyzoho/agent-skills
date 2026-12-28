#!/usr/bin/env node
/*
 * SessionStart hook — Catalyst workspace context bootstrap + prerequisite check.
 * Shared probe and workspace logic live in platforms/shared/session-context.js.
 * This adapter supplies Antigravity MCP discovery, workspacePaths, the 7 s budget,
 * and injectSteps output.
 */

const path = require('path');
const shared = require('../../shared/session-context.js');

function dcLabelFromUrl(url) {
  if (/\$\{DC_DOMAIN\}/.test(String(url || ''))) return 'set by the DC_DOMAIN variable';
  return shared.dcLabelFromHost(url);
}

function findCatalystMcp(projectRoot) {
  const seen = new Set();
  const candidates = [];
  const add = (dir, label) => {
    if (!dir) return;
    for (const name of ['.mcp.json', 'mcp_config.json']) {
      const p = path.join(dir, name);
      if (!seen.has(p)) {
        seen.add(p);
        candidates.push({ p, label });
      }
    }
  };
  add(projectRoot, 'project');
  add(process.cwd(), 'cwd');
  add(path.join(__dirname, '..', '..', '..'), 'plugin');

  for (const { p, label } of candidates) {
    const cfg = shared.readJsonSafe(p);
    const servers = cfg && cfg.mcpServers;
    if (!servers || typeof servers !== 'object') continue;
    const key = Object.keys(servers).find((k) => /catalyst/i.test(k));
    if (key) {
      const server = servers[key] || {};
      return { found: true, source: label, dc: dcLabelFromUrl(server.url || server.serverUrl) };
    }
  }
  return { found: false };
}

function mcpLines(mcp) {
  if (mcp.found) {
    return [
      `MCP: the zcatalyst server is configured (data center: ${mcp.dc}, via the ${mcp.source} MCP config). The plugin ships one server whose host comes from the DC_DOMAIN variable, entered in /plugin when the plugin is enabled (in, com, eu, com.au, ca, sa, jp, ae). Endpoints are data-center-specific — if MCP calls fail with region/auth errors the DC_DOMAIN value may not match the account's DC; update it in /plugin. This hook does NOT verify live MCP connectivity or authentication: before the first MCP resource operation confirm the ZohoMCP_* meta-tools (ZohoMCP_getSchema, ZohoMCP_executeTool, ZohoMCP_listTools, ZohoMCP_getFeatures) are present in the tool list — that is the connectivity signal; the CatalystbyZoho_* names are tool_name values passed to ZohoMCP_executeTool, never visible tools. Expect a one-time authentication on the first call.`,
    ];
  }
  return [
    'MCP: no zcatalyst server was found in the .mcp.json files this hook can see (project or plugin). This is NOT authoritative — it may be configured in global/user settings. Before any MCP resource operation, confirm the ZohoMCP_* meta-tools (ZohoMCP_getSchema, ZohoMCP_executeTool, ZohoMCP_listTools, ZohoMCP_getFeatures) are present in the tool list — that is the connectivity signal; the CatalystbyZoho_* names are tool_name values passed to ZohoMCP_executeTool, never visible tools. If the meta-tools are absent, guide the user through MCP setup (catalyst-zoho-mcp skill). Authentication is established lazily on the first MCP call.',
  ];
}

try {
  shared.runSessionHook({
    issueKey: 'agent',
    budgetMs: 7000,
    budgetSkipBelowMs: 500,
    searchDirs: (hookInput) => {
      const workspaceDirs = Array.isArray(hookInput && hookInput.workspacePaths)
        ? hookInput.workspacePaths
        : [];
      return [...workspaceDirs, process.cwd()];
    },
    findCatalystMcp,
    mcpLines,
    emit(result) {
      process.stdout.write(JSON.stringify({
        injectSteps: [
          { systemMessage: { systemMessage: shared.bannerWithNotes(result) } },
          { ephemeralMessage: result.lines.join('\n') },
        ],
      }));
    },
  });
} catch (e) {
  // never let a hook error disrupt session startup
}
process.exit(0);
