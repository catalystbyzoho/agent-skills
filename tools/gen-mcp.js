#!/usr/bin/env node
// Generates the MCP configs (platforms/claude/.mcp.json for Claude Code: one server driven by
// userConfig; platforms/codex/.mcp.json: one server per Catalyst data center;
// platforms/cursor and platforms/copilot: one IN server with a literal URL) and
// verifies the DC URLs in dc-switching.md and zoho-mcp.md match them.
// Usage: node tools/gen-mcp.js [--check]
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');

// IN first: the first server is the documented default.
const DCS = [
  ['IN', 'in'],
  ['US', 'com'],
  ['EU', 'eu'],
  ['AU', 'com.au'],
  ['CA', 'ca'],
  ['SA', 'sa'],
  ['JP', 'jp'],
  ['UAE', 'ae'],
];

const url = (tld) => `https://zcatalyst.zohomcp.${tld}/mcp/message`;

// Claude Code substitutes ${user_config.KEY} in MCP server config, so it gets one
// server whose host follows the plugin's `dc_domain` option (default IN). Antigravity
// does the same with a `variables` entry. Codex gets one literal server per DC because
// it does not expand variables in `url`, and ships `enabled` flags: IN on, the other
// seven off. Cursor also cannot expand variables in `url`, and a clean Cursor 3.24.12
// install turned every listed plugin server on. Cursor therefore ships one literal
// `zcatalyst` server on the IN URL, the same name Copilot uses. A user in another
// data centre turns that server off and adds their own under a different name in
// ~/.cursor/mcp.json. Copilot ships one literal IN URL for the same reason:
// it has no user prompt, rejects `${DC_DOMAIN:-in}` in a plugin MCP URL, and ignores
// `enabled: false` / `disabled: true`.
const cursor = JSON.stringify(
  {
    mcpServers: {
      zcatalyst: {
        type: 'streamable-http',
        url: url('in'),
      },
    },
  },
  null,
  2
) + '\n';

// Codex: one literal server per DC. Codex cannot expand variables in `url`. IN is enabled;
// the other seven start disabled so a fresh install connects to IN only. Switching DC means
// enabling `zcatalyst-<dc>` in Codex plugin policy (`plugins.<id>.mcp_servers` in
// ~/.codex/config.toml) and disabling the rest. The file carries no `$schema`: the Codex
// package is declared through .codex-plugin/plugin.json, which is not an Agent Plugins 1.0
// manifest either. `http_headers` identifies the client to Zoho MCP.
const codex = JSON.stringify(
  {
    mcpServers: Object.fromEntries(
      DCS.map(([dc, tld]) => {
        const name = `zcatalyst-${dc.toLowerCase()}`;
        const server = {
          type: 'streamable-http',
          url: url(tld),
          http_headers: { 'X-ZMCP-Client': 'codex' },
        };
        if (dc !== 'IN') server.enabled = false;
        else server.enabled = true;
        return [name, server];
      })
    ),
  },
  null,
  2
) + '\n';

const single = JSON.stringify(
  {
    mcpServers: {
      zcatalyst: {
        type: 'streamable-http',
        url: url('${user_config.dc_domain}'),
      },
    },
  },
  null,
  2
) + '\n';

// Antigravity: one server whose host comes from the DC_DOMAIN variable, which agy prompts for in
// /plugin when the plugin is enabled. Variables have no default and are not read from the OS
// environment.
const antigravity = JSON.stringify(
  {
    mcpServers: {
      zcatalyst: {
        serverUrl: url('${DC_DOMAIN}'),
        variables: [
          {
            name: 'DC_DOMAIN',
            title: 'Catalyst data center domain',
            description: DCS.map(([dc, tld]) => `${tld} (${dc})`).join(', ') + '. Enter the domain for your account data center, for example in.',
          },
        ],
      },
    },
  },
  null,
  2
) + '\n';

// Copilot has no prompt for a plugin MCP host and rejects `${DC_DOMAIN:-in}` as an invalid URL
// (verified on Copilot CLI 1.0.129). Shipping all eight servers does not work: Copilot ignores
// `enabled: false` and `disabled: true` in a plugin and turns every server on. The plugin therefore
// ships one `zcatalyst` server with the literal IN URL. A user in another data centre disables
// `zcatalyst` and adds their own server under a different name; with the same name the plugin
// server wins. See dc-switching.md.
const copilot = JSON.stringify(
  {
    mcpServers: {
      zcatalyst: {
        type: 'streamable-http',
        url: url('in'),
      },
    },
  },
  null,
  2
) + '\n';

const outputs = {
  'mcp_config.json': antigravity,
  // Antigravity loads rules only from rules/AGENTS.md; CATALYST.md stays the source.
  'rules/AGENTS.md': fs.readFileSync(path.join(root, 'CATALYST.md'), 'utf8'),
  'platforms/claude/.mcp.json': single,
  'platforms/codex/.mcp.json': codex,
  'platforms/cursor/.mcp.json': cursor,
  'platforms/copilot/.mcp.json': copilot,
};
let failed = false;

if (check) {
  for (const [file, expected] of Object.entries(outputs)) {
    const full = path.join(root, file);
    const actual = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
    if (actual !== expected) {
      console.error(`out of sync: ${file} (run node tools/gen-mcp.js)`);
      failed = true;
    }
  }
  const claude = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/plugin.json'), 'utf8'));
  const opt = claude.userConfig && claude.userConfig.dc_domain;
  const tlds = DCS.map(([, tld]) => tld);
  if (!opt || opt.default !== tlds[0]) {
    console.error('.claude-plugin/plugin.json userConfig.dc_domain must exist and default to the IN domain');
    failed = true;
  }
  for (const tld of tlds) {
    if (!opt || !opt.description.includes(`${tld} (`)) {
      console.error(`userConfig.dc_domain description does not list the ${tld} domain`);
      failed = true;
    }
  }
  const doc = fs.readFileSync(path.join(root, 'skills/catalyst-zoho-mcp/references/dc-switching.md'), 'utf8');
  for (const [dc, tld] of DCS) {
    if (!doc.includes(`| ${dc} |`) || !doc.includes(`\`${url(tld)}\``)) {
      console.error(`dc-switching.md is missing or has a wrong URL for ${dc}`);
      failed = true;
    }
  }
  // The docs list DCs in the docs-site order (not IN first); a swapped row must fail.
  const DOC_ORDER = ['US', 'EU', 'IN', 'AU', 'CA', 'SA', 'JP', 'UAE'];
  const zohoMcp = fs.readFileSync(path.join(root, 'skills/catalyst-zoho-mcp/references/zoho-mcp.md'), 'utf8');
  for (const [label, text] of [['dc-switching.md', doc], ['zoho-mcp.md', zohoMcp]]) {
    const rows = text.split('\n').map((l) => l.trim()).map((l) => /^\| (IN|US|EU|AU|CA|SA|JP|UAE) \|/.exec(l)).filter(Boolean).map((m) => m[1]);
    if (rows.join(',') !== DOC_ORDER.join(',')) {
      console.error(`${label} DC table rows must be ${DOC_ORDER.join(', ')} (found ${rows.join(', ') || 'none'})`);
      failed = true;
    }
    for (const [dc, tld] of DCS) {
      const row = text.split('\n').map((l) => l.trim()).find((l) => l.startsWith(`| ${dc} |`));
      if (!row || !row.includes(`\`${url(tld)}\``)) {
        console.error(`${label}: the ${dc} row has a missing or wrong URL`);
        failed = true;
      }
    }
  }
  const agProbe = JSON.parse(fs.readFileSync(path.join(root, '.antigravity-plugin/plugin.json'), 'utf8'));
  if (agProbe.name !== 'catalyst-by-zoho') {
    console.error('.antigravity-plugin/plugin.json name must be catalyst-by-zoho');
    failed = true;
  }
  const marketplaceFiles = [
    '.claude-plugin/marketplace.json',
    '.cursor-plugin/marketplace.json',
    '.agents/plugins/marketplace.json',
    '.github/plugin/marketplace.json',
  ];
  const pluginFiles = ['.antigravity-plugin/plugin.json', '.claude-plugin/plugin.json', '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json', '.github/plugin/plugin.json'];
  const source = JSON.parse(fs.readFileSync(path.join(root, 'manifest.source.json'), 'utf8'));
  for (const f of marketplaceFiles) {
    const m = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
    const names = [m.name, ...(m.plugins || []).map((p) => p.name)];
    if (names.some((n) => n !== source.name)) {
      console.error(`${f}: marketplace and plugin names must all be "${source.name}" (found ${names.join(', ')})`);
      failed = true;
    }
  }
  for (const f of pluginFiles) {
    const m = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
    if (m.name !== source.name) {
      console.error(`${f}: name must be "${source.name}" (found ${m.name})`);
      failed = true;
    }
  }
  // Each client manifest must name that client's own MCP, hook, and command files.
  // Generator --check previously passed when Copilot's manifest pointed at Claude's MCP file.
  const norm = (p) => String(p || '').replace(/^\.\//, '');
  const ownFiles = {
    '.claude-plugin/plugin.json': {
      mcpServers: 'platforms/claude/.mcp.json',
      hooks: 'platforms/claude/hooks/hooks.json',
      commands: 'platforms/claude/commands/',
    },
    '.cursor-plugin/plugin.json': {
      mcpServers: 'platforms/cursor/.mcp.json',
      hooks: 'platforms/cursor/hooks/hooks.json',
      commands: 'platforms/cursor/commands/',
    },
    '.codex-plugin/plugin.json': {
      mcpServers: 'platforms/codex/.mcp.json',
      hooks: 'platforms/codex/hooks/hooks.json',
    },
    '.github/plugin/plugin.json': {
      mcpServers: 'platforms/copilot/.mcp.json',
      hooks: 'platforms/copilot/hooks/hooks.json',
      commands: 'platforms/copilot/commands/',
    },
  };
  for (const [file, expected] of Object.entries(ownFiles)) {
    const m = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    for (const [key, want] of Object.entries(expected)) {
      if (norm(m[key]) !== want) {
        console.error(`${file}: ${key} must be ${want} (found ${m[key] || 'missing'})`);
        failed = true;
      }
    }
  }
  const agManifest = JSON.parse(fs.readFileSync(path.join(root, '.antigravity-plugin/plugin.json'), 'utf8'));
  if (agManifest.mcpServers || agManifest.hooks || agManifest.commands) {
    console.error('.antigravity-plugin/plugin.json must not point MCP, hooks, or commands at another client');
    failed = true;
  }
  if (!fs.existsSync(path.join(root, 'mcp_config.json')) || !fs.existsSync(path.join(root, 'hooks.json'))) {
    console.error('Antigravity must load MCP from mcp_config.json and hooks from hooks.json');
    failed = true;
  }
  if (failed) process.exit(1);
  console.log('MCP files, Claude userConfig, dc-switching.md, and skill in sync');
} else {
  for (const [file, content] of Object.entries(outputs)) {
    fs.writeFileSync(path.join(root, file), content);
  }
  console.log('updated ' + Object.keys(outputs).join(', '));
}
