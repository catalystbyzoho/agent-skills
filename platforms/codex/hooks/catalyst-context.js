#!/usr/bin/env node
/*
 * SessionStart hook — Catalyst workspace context bootstrap + prerequisite check.
 * Shared probe and workspace logic live in platforms/shared/session-context.js.
 * This adapter supplies Codex MCP discovery, the 11 s probe budget, and Codex output.
 */

const path = require('path');
const shared = require('../../shared/session-context.js');

function findCatalystMcp(projectRoot) {
  const seen = new Set();
  const candidates = [];
  const add = (dir, label) => {
    if (!dir) return;
    const p = path.join(dir, '.mcp.json');
    if (seen.has(p)) return;
    seen.add(p);
    candidates.push({ p, label });
  };
  add(projectRoot, 'project');
  add(process.cwd(), 'cwd');
  const codexRoot = process.env.PLUGIN_ROOT || process.env.CLAUDE_PLUGIN_ROOT;
  add(codexRoot && path.join(codexRoot, 'platforms', 'codex'), 'plugin');
  add(codexRoot, 'plugin');

  for (const { p, label } of candidates) {
    const cfg = shared.readJsonSafe(p);
    const servers = cfg && (cfg.mcpServers || cfg.mcp_servers || cfg);
    if (!servers || typeof servers !== 'object') continue;
    const definitions = Object.entries(servers)
      .filter(([key, value]) => /catalyst/i.test(key) && value && typeof value === 'object')
      .map(([key, value]) => ({ key, dc: shared.dcLabelFromHost(value.url), enabled: value.enabled }));
    if (definitions.length > 0) {
      return { found: true, source: label, definitions };
    }
  }
  return { found: false };
}

function mcpLines(mcp) {
  if (mcp.found) {
    return [
      `MCP: ${mcp.definitions.length} Catalyst server definition(s) were found via ${mcp.source} .mcp.json. The plugin ships one zcatalyst-<dc> server per data center; zcatalyst-in is enabled by default and the others start disabled. Effective enablement is the Codex plugin policy in ~/.codex/config.toml. Definitions are not proof of connectivity or authentication. Before the first MCP resource operation confirm the ZohoMCP_* meta-tools (ZohoMCP_getSchema, ZohoMCP_executeTool, ZohoMCP_listTools, ZohoMCP_getFeatures) are present in the tool list — that is the connectivity signal; the CatalystbyZoho_* names are tool_name values passed to ZohoMCP_executeTool, never visible tools.`,
    ];
  }
  return [
    'MCP: no Catalyst server definition was found in the .mcp.json files this hook can see (project or plugin). This is NOT authoritative — it may be configured in global/user settings. Before any MCP resource operation, confirm the ZohoMCP_* meta-tools are present. If they are absent, load the catalyst-switch-dc skill and guide the user through explicit regional setup.',
  ];
}

function main() {
  shared.runSessionHook({
    issueKey: 'codex',
    budgetMs: 11000,
    searchDirs: (hookInput) => [
      hookInput && hookInput.cwd,
      process.env.CODEX_WORKSPACE_ROOT,
      process.env.CLAUDE_PROJECT_DIR,
      process.cwd(),
    ],
    findCatalystMcp,
    mcpLines,
    extraLines: () => [
      'MCP data center: a fresh install uses IN (zcatalyst-in) unless ~/.codex/config.toml enables a different zcatalyst-<dc> server. Do not infer a data center. If List_All_Organizations returns empty or the wrong org, load the catalyst-switch-dc skill and have the user confirm their data center.',
    ],
    emit(result) {
      process.stdout.write(JSON.stringify({
        systemMessage: shared.bannerWithNotes(result),
        hookSpecificOutput: {
          hookEventName: 'SessionStart',
          additionalContext: result.lines.join('\n'),
        },
      }));
    },
  });
}

if (require.main === module) {
  try {
    main();
  } catch (e) {
    // never let a hook error disrupt session startup
  }
  process.exit(0);
}

module.exports = {
  findCatalystMcp,
  parseConfigBins: shared.parseConfigBins,
  main,
};
