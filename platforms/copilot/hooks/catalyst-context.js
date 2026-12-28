#!/usr/bin/env node
/*
 * SessionStart hook — Catalyst workspace context bootstrap + prerequisite check.
 * Shared probe and workspace logic live in platforms/shared/session-context.js.
 * This adapter supplies workspace lookup and Copilot CLI / VS Code output.
 */

const shared = require('../../shared/session-context.js');

function mcpLines() {
  return [
    'MCP: The plugin starts on IN. The user may have switched data centers. Check the enabled server with copilot mcp list or in VS Code before using it. Confirm that the ZohoMCP_* meta-tools are available. Pass CatalystbyZoho_* names to ZohoMCP_executeTool as tool_name values.',
  ];
}

try {
  shared.runSessionHook({
    issueKey: 'agent',
    budgetMs: 11000,
    searchDirs: (hookInput) => [
      hookInput && hookInput.cwd,
      process.env.COPILOT_PROJECT_DIR,
      process.env.CLAUDE_PROJECT_DIR,
      process.cwd(),
    ],
    mcpLines,
    emit(result) {
      const additionalContext = result.lines.join('\n');
      process.stdout.write(JSON.stringify({
        systemMessage: shared.bannerWithNotes(result),
        additionalContext,
        hookSpecificOutput: {
          hookEventName: 'SessionStart',
          additionalContext,
        },
      }));
    },
  });
} catch (e) {
  // never let a hook error disrupt session startup
}
process.exit(0);
