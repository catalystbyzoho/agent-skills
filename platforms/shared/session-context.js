'use strict';
/*
 * Shared SessionStart logic for the Catalyst plugin hooks.
 * Each client adapter supplies MCP discovery, workspace lookup, and output shape.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const MIN_NODE_CLI2 = [24, 15, 0];
const MIN_CLI = [1, 27, 0];
const MIN_NODE_MAJOR = 20;
const DC_LABELS = { com: 'US', eu: 'EU', in: 'IN', 'com.au': 'AU', ca: 'CA', sa: 'SA', jp: 'JP', ae: 'UAE' };

function homeDir() {
  return process.env.HOME || process.env.USERPROFILE || '';
}

function readJsonSafe(p) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return null;
  }
}

function readHookInput() {
  try {
    if (process.stdin.isTTY) return null;
    const raw = fs.readFileSync(0, 'utf8');
    if (!raw || !raw.trim()) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function dcLabelFromHost(url) {
  try {
    const host = new URL(String(url || '')).hostname.toLowerCase();
    const m = /^(?:zcatalyst|catalyst)\.zohomcp\.(com\.au|com|eu|in|ca|sa|jp|ae)$/.exec(host);
    if (!m) return 'custom or unrecognised';
    return DC_LABELS[m[1]];
  } catch (_) {
    return 'custom or unrecognised';
  }
}

function parseSemver(s) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(s || '');
  return m ? [+m[1], +m[2], +m[3]] : null;
}

function gte(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return true;
    if (a[i] < b[i]) return false;
  }
  return true;
}

function configSetRemedy(cliVer, assignment) {
  return cliVer && cliVer[0] >= 2
    ? 'catalyst config set ' + assignment
    : 'catalyst config:set ' + assignment;
}

function functionsExecuteLabel(cliVer) {
  return cliVer && cliVer[0] >= 2 ? 'functions execute' : 'functions:execute';
}

function parseConfigBins(out) {
  const map = {};
  if (!out) return map;
  const re = /\b(node\d+|java\d+|python3_\d+)\.bin=([^\r\n]*)/g;
  let m;
  while ((m = re.exec(out))) {
    const value = m[2].trim();
    if (value) map[m[1]] = value;
  }
  return map;
}

function parseConfigBinsJson(raw) {
  const map = {};
  if (!raw) return map;
  try {
    const doc = JSON.parse(raw);
    const entries = doc && doc.version === 1 && doc.ok === true && doc.data && Array.isArray(doc.data.entries)
      ? doc.data.entries
      : [];
    for (const entry of entries) {
      if (!entry || typeof entry.key !== 'string') continue;
      const m = /^(node\d+|java\d+|python3_\d+)\.bin$/.exec(entry.key);
      if (!m) continue;
      const value = entry.value == null ? '' : String(entry.value).trim();
      if (value) map[m[1]] = value;
    }
  } catch (_) {
    // unreadable config: treat as no overrides
  }
  return map;
}

function scanProject(root) {
  const configs = [];
  let hasDockerfile = false;
  let visited = 0;
  const SKIP = new Set([
    'node_modules', '.git', '.catalyst', 'dist', 'build',
    '.next', 'target', '__pycache__', 'coverage', '.venv', 'venv',
  ]);

  const walk = (dir, depth) => {
    if (depth > 4 || visited > 6000) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      return;
    }
    for (const ent of entries) {
      visited++;
      const name = ent.name;
      if (ent.isDirectory()) {
        if (SKIP.has(name) || name.startsWith('.')) continue;
        walk(path.join(dir, name), depth + 1);
      } else if (name === 'catalyst-config.json' || name === 'app-config.json') {
        configs.push(path.join(dir, name));
      } else if (name === 'Dockerfile' || name.startsWith('Dockerfile.')) {
        hasDockerfile = true;
      }
    }
  };

  walk(root, 0);
  return { configs, hasDockerfile };
}

function detectRequiredRuntimes(configs) {
  const need = { node: 0, java: 0, python: 0 };
  for (const p of configs) {
    let txt;
    try {
      txt = fs.readFileSync(p, 'utf8');
    } catch (e) {
      continue;
    }
    let m;
    const nodeRe = /\bnode(\d{2})\b/g;
    while ((m = nodeRe.exec(txt))) need.node = Math.max(need.node, +m[1]);
    const javaRe = /\bjava(\d{1,2})\b/g;
    while ((m = javaRe.exec(txt))) need.java = Math.max(need.java, +m[1]);
    const pyRe = /\bpython[_-]?(\d)[._](\d{1,2})\b/gi;
    while ((m = pyRe.exec(txt))) need.python = Math.max(need.python, +m[1] * 100 + +m[2]);
  }
  return need;
}

function statusProjectNotes(status, rcSel, selectionNote) {
  const notes = [];
  if (selectionNote) {
    notes.push(`Note: ${selectionNote}. Confirm the active project and environment with the user before any operation.`);
  }
  const p = status && status.project;
  if (status && !p) {
    notes.push('Note: catalyst status --json did not report an active project. Confirm the project and environment with the user before any operation.');
    return notes;
  }
  if (!p) return notes;
  const sameProject = !p.id || !rcSel.projectId || p.id === rcSel.projectId;
  const sameEnv = !p.environment || !rcSel.envName || p.environment.toLowerCase() === rcSel.envName.toLowerCase();
  if (!sameProject || !sameEnv) {
    notes.push(
      `WARNING: the Catalyst CLI reports project ${p.name || ''} (${p.id || 'unknown'}) in environment ${p.environment || 'unknown'}, which differs from the .catalystrc selection (${rcSel.projectId || 'unknown'}, ${rcSel.envName || 'unknown'}). The CLI values are shown above and are authoritative; confirm with the user before any operation.`
    );
  }
  if (p.environment && /prod|live/i.test(p.environment) && !rcSel.isProduction) {
    notes.push('PRODUCTION: the CLI reports the active environment is production. Confirm every write, delete or schema change with the user.');
  }
  return notes;
}

function createProbe(options) {
  const startedAt = Date.now();
  const budgetMs = options.budgetMs || 0;
  const skipBelowMs = options.budgetSkipBelowMs || 0;
  let probeCwd;
  let budgetSkipped = false;
  let statusCache;

  function timeLeft() {
    if (!budgetMs) return Infinity;
    return budgetMs - (Date.now() - startedAt);
  }

  function runCmd(cmd, timeoutMs) {
    const left = timeLeft();
    if (budgetMs && left < Math.max(skipBelowMs, 1) && left !== Infinity) {
      budgetSkipped = true;
      return null;
    }
    try {
      const out = execSync(cmd, {
        cwd: probeCwd,
        timeout: budgetMs ? Math.min(timeoutMs, Math.max(left, 1)) : timeoutMs,
        stdio: ['ignore', 'pipe', 'pipe'],
        encoding: 'utf8',
        windowsHide: true,
      });
      return (out || '').trim();
    } catch (e) {
      if (e && (e.status === 127 || e.status === 9009)) return null;
      const stdout = e && e.stdout ? e.stdout.toString().trim() : '';
      const stderr = e && e.stderr ? e.stderr.toString().trim() : '';
      const combined = [stdout, stderr].filter(Boolean).join('\n');
      if (!combined) return null;
      if (/not recognized|command not found|is not recognized|No such file or directory/i.test(combined)
          && !/\d+\.\d+/.test(combined) && combined[0] !== '{') return null;
      if (/\d+\.\d+/.test(combined) || combined.trim().startsWith('{')) return stdout || stderr;
      return null;
    }
  }

  function readStatus() {
    if (statusCache !== undefined) return statusCache;
    statusCache = null;
    const raw = runCmd('catalyst status --json', 8000);
    try {
      const doc = JSON.parse(raw);
      const data = doc && doc.version === 1 && doc.ok === true ? doc.data : null;
      if (data && data.auth && typeof data.auth.signedIn === 'boolean') statusCache = data;
    } catch (_) {
      // unknown
    }
    return statusCache;
  }

  function runPrereqChecks(root, issueKey) {
    const issues = [];
    let skipped = false;
    const outOfTime = () => {
      if (!budgetMs || timeLeft() > 0) return false;
      if (!skipped) {
        skipped = true;
        issues.push({
          level: 'warn',
          user: 'Some prerequisite checks were skipped because they took too long. Run them manually if a Catalyst command fails.',
          [issueKey]: 'The session-start prerequisite checks ran out of time and some were skipped. Do not assume the toolchain is healthy; verify before relying on it.',
        });
      }
      return true;
    };

    const nodeRaw = runCmd('node -v', 6000);
    if (outOfTime()) return { issues };
    const nodeMajor = nodeRaw ? parseInt(nodeRaw.replace(/^v/, '').split('.')[0], 10) : null;
    if (nodeRaw === null && !budgetSkipped) {
      issues.push({
        level: 'blocker',
        user: "Node.js not found on PATH — Catalyst CLI 1.x needs Node 20+, and CLI 2.x needs Node 24.15.0 or later.",
        [issueKey]: 'Node.js is not on PATH. The Catalyst CLI cannot run. Guide the user to install Node 20+ for CLI 1.x, or Node 24.15.0 or later for CLI 2.x, before any CLI/scaffold step.',
      });
    } else if (Number.isFinite(nodeMajor) && nodeMajor < MIN_NODE_MAJOR) {
      issues.push({
        level: 'blocker',
        user: `Node.js ${nodeRaw} detected — the Catalyst CLI requires Node ${MIN_NODE_MAJOR}+.`,
        [issueKey]: `Node.js ${nodeRaw} is below the CLI minimum (Node ${MIN_NODE_MAJOR}+). CLI commands may fail; guide the user to upgrade Node before scaffolding/deploying.`,
      });
    }

    const cliRaw = runCmd('catalyst -v', 6000);
    if (outOfTime()) return { issues };
    const cliVer = parseSemver(cliRaw);
    if (cliRaw === null && !budgetSkipped) {
      const cliPath = runCmd(process.platform === 'win32' ? 'where catalyst' : 'command -v catalyst', 4000);
      if (cliPath) {
        const where = cliPath.split(/\r?\n/)[0];
        issues.push({
          level: 'blocker',
          user: `Catalyst CLI is installed (${where}) but not responding to 'catalyst -v' — the install may be broken. Reinstall: npm i -g zcatalyst-cli@latest`,
          [issueKey]: `The Catalyst CLI binary exists (${where}) but 'catalyst -v' failed — likely a broken install (or a transient error). Do not assume CLI commands will work; if commands keep failing, guide the user to reinstall/repair before scaffolding or deploying.`,
        });
      } else if (!budgetSkipped) {
        issues.push({
          level: 'blocker',
          user: "Catalyst CLI not found on PATH — install with: npm i -g zcatalyst-cli (CLI 1.x needs Node 20+; CLI 2.x needs Node 24.15.0 or later).",
          [issueKey]: 'The Catalyst CLI is not installed / not on PATH. Do NOT attempt catalyst commands; guide the user to run `npm i -g zcatalyst-cli` first.',
        });
      }
    } else if (cliRaw !== null && !cliVer) {
      issues.push({
        level: 'warn',
        user: `Could not parse Catalyst CLI version from "${cliRaw}". Ensure it is v${MIN_CLI.join('.')}+ for non-interactive (-ni) mode.`,
        [issueKey]: `Catalyst CLI version could not be parsed ("${cliRaw}"). Verify it is >= ${MIN_CLI.join('.')} before relying on -ni commands.`,
      });
    } else if (cliVer && !gte(cliVer, MIN_CLI)) {
      issues.push({
        level: 'blocker',
        user: `Catalyst CLI v${cliVer.join('.')} detected — non-interactive (-ni) mode needs v${MIN_CLI.join('.')}+. Upgrade: npm i -g zcatalyst-cli@latest`,
        [issueKey]: `Catalyst CLI is v${cliVer.join('.')}, below v${MIN_CLI.join('.')}. Non-interactive (-ni) commands (init, functions:add, etc.) are unavailable — either guide the user to upgrade, or fall back to the documented interactive flow. Do not emit -ni commands as if they will work.`,
      });
    }
    const nodeVer = parseSemver(nodeRaw);
    if (cliVer && cliVer[0] >= 2 && nodeVer && !gte(nodeVer, MIN_NODE_CLI2)) {
      issues.push({
        level: 'blocker',
        user: `Node.js ${nodeVer.join('.')} detected — Catalyst CLI 2.x requires Node ${MIN_NODE_CLI2.join('.')} or later.`,
        [issueKey]: `Node.js ${nodeVer.join('.')} is below the Catalyst CLI 2.x minimum (${MIN_NODE_CLI2.join('.')}). CLI commands will fail; guide the user to upgrade Node first.`,
      });
    }

    if (cliRaw !== null) {
      const status = cliVer && cliVer[0] >= 2 ? readStatus() : null;
      let who = null;
      if (cliVer && cliVer[0] >= 2) {
        if (status) {
          const warnings = Array.isArray(status.warnings) ? status.warnings : [];
          const loginUnreadable = warnings.some((w) => w && w.code === 'STATUS_UNREADABLE' && (w.source === 'login store' || w.source === 'data centre'));
          if (status.auth.signedIn) who = 'Logged as';
          else if (loginUnreadable) who = 'Sign-in status unavailable';
          else who = 'Not logged in';
        }
      } else if (cliVer) {
        who = runCmd('catalyst whoami 2>&1', 8000);
      }
      const signInUnavailable = who === 'Sign-in status unavailable';
      const loggedOut = who && !signInUnavailable && /(not\s+logged|please\s+log\s?in|log\s?in\s+required|no\b[^.]*\bcredential|run\s+[^.]*\blogin)/i.test(who);
      if (signInUnavailable) {
        issues.push({
          level: 'warn',
          user: 'Catalyst CLI sign-in status is unavailable — `catalyst status --json` could not read the login store. Do not treat this as signed out.',
          [issueKey]: 'The Catalyst CLI could not read its login store (`STATUS_UNREADABLE`). Do not report the user as logged out. Ask them to run `catalyst status` and only then `catalyst login` if the CLI itself reports signed out.',
        });
      }
      if (loggedOut) {
        issues.push({
          level: 'blocker',
          user: 'Catalyst CLI is not logged in. Run `catalyst login` (or `catalyst login --dc <dc> ' + (cliVer && cliVer[0] >= 2 ? '--non-interactive`, approve the URL, then run `catalyst login --complete' : '-ni') + '`) before init/deploy/pull.',
          [issueKey]: 'The Catalyst CLI is not authenticated (' + (cliVer && cliVer[0] >= 2 ? '`catalyst status --json` reports signed out' : '`catalyst whoami` reports no active session') + '). CLI cloud operations (init, deploy, ' + (cliVer && cliVer[0] >= 2 ? 'functions add' : 'functions:add') + ', pull) will fail. Guide the user to run `catalyst login` before attempting them; do not emit those commands expecting success.',
        });
      }
      if (outOfTime()) return { issues };
    }

    const { configs, hasDockerfile } = scanProject(root);
    const need = detectRequiredRuntimes(configs);
    const needsAnyRuntime = need.node > 0 || need.java > 0 || need.python > 0;
    let cfgBins = {};
    if (needsAnyRuntime && cliVer) {
      cfgBins = cliVer[0] === 1
        ? parseConfigBins(runCmd('catalyst config:list', 8000))
        : parseConfigBinsJson(runCmd('catalyst config list --json', 8000));
    }

    const configuredButMissing = (val) => val && (path.isAbsolute(val) || /^[A-Za-z]:[\\/]/.test(val)) && !fs.existsSync(val);

    if (need.node > 0) {
      const key = `node${need.node}`;
      const cfg = cfgBins[key];
      if (configuredButMissing(cfg)) {
        issues.push({
          level: 'warn',
          user: `A component targets node${need.node}; CLI override '${key}.bin=${cfg}' points to a path that no longer exists. Fix: ${configSetRemedy(cliVer, key + '.bin=<path-to-node' + need.node + '>')}`,
          [issueKey]: `node${need.node} is mapped via CLI config '${key}.bin' to a missing path (${cfg}); local serve/execute for that component will fail until the path is corrected or node${need.node} is on PATH.`,
        });
      } else if (!cfg && Number.isFinite(nodeMajor) && nodeMajor !== null && nodeMajor < need.node) {
        issues.push({
          level: 'warn',
          user: `A component targets node${need.node} but Node ${nodeRaw} is installed and no '${key}.bin' override is set. Install node${need.node}, or run: ${configSetRemedy(cliVer, key + '.bin=<path-to-node' + need.node + '>')}`,
          [issueKey]: `A component declares node${need.node}; installed Node is ${nodeRaw} with no CLI '${key}.bin' override. Local execution may diverge from / fail against the deploy runtime.`,
        });
      }
    }

    if (need.java > 0) {
      const key = `java${need.java}`;
      const cfg = cfgBins[key];
      if (configuredButMissing(cfg)) {
        issues.push({
          level: 'warn',
          user: `A component declares java${need.java}; CLI override '${key}.bin=${cfg}' points to a path that no longer exists. Fix: ${configSetRemedy(cliVer, key + '.bin=<path>')}`,
          [issueKey]: `java${need.java} is mapped via CLI config '${key}.bin' to a missing path (${cfg}); serve/execute for that component will fail until corrected.`,
        });
      } else if (!cfg && runCmd('java -version 2>&1', 6000) === null && (!budgetMs || timeLeft() > 0) && !budgetSkipped) {
        issues.push({
          level: 'warn',
          user: `A component declares java${need.java} but 'java' is not on PATH and no '${key}.bin' override is set. Install a JDK, or run: ${configSetRemedy(cliVer, key + '.bin=<path>')}`,
          [issueKey]: `A Java stack (java${need.java}) is declared locally, 'java' is not on PATH, and no CLI '${key}.bin' override exists. catalyst serve / ${functionsExecuteLabel(cliVer)} for that component will fail.`,
        });
      }
    }

    if (need.python > 0) {
      const minor = need.python % 100;
      const key = `python3_${minor}`;
      const pyLabel = `python_3_${minor}`;
      const cfg = cfgBins[key];
      if (configuredButMissing(cfg)) {
        issues.push({
          level: 'warn',
          user: `A component declares ${pyLabel}; CLI override '${key}.bin=${cfg}' points to a path that no longer exists. Fix: ${configSetRemedy(cliVer, key + '.bin=<path>')}`,
          [issueKey]: `${pyLabel} is mapped via CLI config '${key}.bin' to a missing path (${cfg}); serve/execute for that component will fail until corrected.`,
        });
      } else if (!cfg && runCmd('python3 --version 2>&1', 6000) === null && runCmd('python --version 2>&1', 6000) === null && (!budgetMs || timeLeft() > 0) && !budgetSkipped) {
        issues.push({
          level: 'warn',
          user: `A component declares ${pyLabel} but no 'python3' is on PATH and no '${key}.bin' override is set. Install Python, or run: ${configSetRemedy(cliVer, key + '.bin=<path>')}`,
          [issueKey]: `A Python stack (${pyLabel}) is declared locally, no python3 is on PATH, and no CLI '${key}.bin' override exists. catalyst serve / ${functionsExecuteLabel(cliVer)} for that component will fail.`,
        });
      }
    }

    if (hasDockerfile) {
      const dockerRaw = runCmd('docker info --format "{{.ServerVersion}}" 2>&1', 5000);
      if ((!budgetMs || timeLeft() > 0) && !budgetSkipped && (dockerRaw === null || /error|cannot connect|refused/i.test(dockerRaw))) {
        issues.push({
          level: 'warn',
          user: 'A custom (Docker) runtime is present but Docker is not running/accessible — start Docker Desktop or the daemon before building/deploying it.',
          [issueKey]: 'A Dockerfile (custom runtime) exists but the Docker daemon is not reachable. Building or deploying the custom-runtime AppSail will fail until Docker is running and accessible.',
        });
      }
    }

    return { issues };
  }

  return {
    setProbeCwd(dir) { probeCwd = dir; },
    runCmd,
    readStatus,
    getStatusCache() { return statusCache; },
    runPrereqChecks,
  };
}

function findRcPath(searchDirs) {
  for (const dir of searchDirs) {
    if (!dir) continue;
    const candidate = path.join(dir, '.catalystrc');
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function selectWorkspace(rc) {
  const projects = (Array.isArray(rc.projects) ? rc.projects : []).filter((p) => p && typeof p === 'object');
  const active = projects.find(p => p.idx != null && p.idx === rc.actives?.project);
  const project = active || projects.find(p => p.idx != null && p.idx === rc.defaults?.project);
  if (!project?.id) return null;

  const envIdx = active ? rc.actives.env : rc.defaults.env;
  const env = Array.isArray(project.env) && project.env.find(e => e?.idx != null && e.idx === envIdx);
  return {
    selectionNote: !env ? 'no environment is selected' : active ? '' : 'the default project was used',
    rcProjectId: project.id,
    rcProjectName: project.name || '',
    orgId: env?.id || '',
    rcEnvName: env?.name || '',
    envType: env?.type || '',
    domain: (project.domain && project.domain.name) || '',
    timezone: project.timezone || '',
  };
}

function collectSession(options) {
  const hookInput = options.readInput === false ? null : (options.hookInput !== undefined ? options.hookInput : readHookInput());
  const searchDirs = options.searchDirs(hookInput).filter(Boolean);
  const rcPath = findRcPath(searchDirs);
  if (!rcPath) return null;

  const rc = readJsonSafe(rcPath);
  if (!rc) return null;

  const selected = selectWorkspace(rc);
  if (!selected) {
    const banner = 'Catalyst workspace detected. No project is selected. Confirm the project and environment before any operation.';
    return { banner, lines: [banner], issues: [], blockers: [], warns: [], statusNotes: [] };
  }

  const projectRoot = path.dirname(rcPath);
  const probe = createProbe(options);
  probe.setProbeCwd(projectRoot);

  let issues = [];
  try {
    issues = probe.runPrereqChecks(projectRoot, options.issueKey).issues;
  } catch (e) {
    issues = [];
  }

  let projectId = selected.rcProjectId;
  let projectName = selected.rcProjectName;
  let envName = selected.rcEnvName;
  const statusCache = probe.getStatusCache();
  const statusProject = statusCache && statusCache.project && typeof statusCache.project === 'object'
    ? statusCache.project
    : null;
  if (statusProject) {
    if (statusProject.id) projectId = String(statusProject.id);
    if (statusProject.name) projectName = String(statusProject.name);
    if (statusProject.environment) envName = String(statusProject.environment);
  }

  const rcIsProduction = /prod|live/i.test(`${selected.envType} ${selected.rcEnvName}`);
  const isProduction = /prod|live/i.test(`${selected.envType} ${envName}`);

  const lines = [
    'Catalyst workspace detected (.catalystrc).',
    `- Org ID: ${selected.orgId || '(unknown)'}`,
    `- Project: ${projectName || '(unnamed)'} (project_id=${projectId || 'unknown'})`,
    `- Environment: ${envName || 'unknown'}${isProduction ? ' (PRODUCTION)' : ''}`,
    selected.domain ? `- Domain: ${selected.domain}` : null,
    selected.timezone ? `- Timezone: ${selected.timezone}` : null,
    'Do NOT re-derive these with List_All_Organizations / List_All_Projects. Before MCP resource operations, follow the canonical pre-flight (skills/catalyst-basics/references/preflight.md): confirm the MCP account and CLI agree via CatalystbyZoho_Get_Project_By_Id on this project, then operate. Never assume an org/project that is not in .catalystrc — if .catalystrc is absent, resolve and confirm the project with the user first (see the pre-flight Golden Rule).',
    'Local-first workflow: Catalyst has three environments — Local (this machine, via `catalyst serve`), Development (remote sandbox, the default `catalyst deploy` target), and Production (remote/live, reached only by migrating verified Development changes up). For components you run yourself (Functions, AppSail, Slate), serve and test on Local before deploying to Development, and promote to Production only after Development is verified. Local is coupled to Development: it has no standalone data plane, so Data Store / Stratus / other managed-service calls proxy to the Development environment and act on real Development data. Do not deploy freshly written or changed serve-able code without a local serve + test pass first. Full loop: skills/catalyst-basics/references/project-basics.md -> Environments.',
    'Catalyst MCP operates on LIVE cloud resources: writes, deletes, and schema changes take effect immediately and may be irreversible or incur billing.',
    isProduction
      ? 'The active environment is PRODUCTION. Before any write, delete, or schema change, explicitly confirm with the user, name the exact resource and environment, and warn that the change is live and may be irreversible. Never perform destructive operations in production without explicit user confirmation.'
      : null,
  ].filter(Boolean);

  let mcp = { found: false };
  try {
    if (options.findCatalystMcp) mcp = options.findCatalystMcp(projectRoot);
  } catch (e) {
    mcp = { found: false };
  }
  lines.push(...options.mcpLines(mcp));
  if (typeof options.extraLines === 'function') lines.push(...options.extraLines(mcp));

  const statusNotes = statusProjectNotes(statusCache, {
    projectId: selected.rcProjectId,
    envName: selected.rcEnvName,
    isProduction: rcIsProduction,
  }, selected.selectionNote);
  lines.push(...statusNotes);

  const blockers = issues.filter((i) => i.level === 'blocker');
  const warns = issues.filter((i) => i.level === 'warn');
  if (issues.length > 0) {
    lines.push(
      'Local toolchain prerequisite check (run at session start) found unmet prerequisites — surface the fix to the user before attempting the affected operations; do not scaffold or emit commands that cannot succeed:'
    );
    for (const i of blockers) lines.push(`- [BLOCKER] ${i[options.issueKey]}`);
    for (const i of warns) lines.push(`- [WARN] ${i[options.issueKey]}`);
  }

  const banner = isProduction
    ? `⚠️  Catalyst: active environment is PRODUCTION (${envName || 'unknown'}${selected.domain ? `, ${selected.domain}` : ''}). MCP operations run on live resources — writes and deletes take effect immediately and may be irreversible. Confirm each change before it runs.`
    : `⚠️  Catalyst workspace active. Environment: ${envName || 'unknown'}${selected.domain ? ` (${selected.domain})` : ''}. MCP operations run on live cloud resources; deletions are permanent and may incur billing.`;

  return {
    lines,
    banner,
    issues,
    blockers,
    warns,
    statusNotes,
    isProduction,
    envName,
    domain: selected.domain,
  };
}

function runSessionHook(options) {
  const result = collectSession(options);
  if (!result) return;
  options.emit(result);
}

function bannerWithNotes(result) {
  let systemMessage = result.banner;
  if (result.statusNotes.length > 0) systemMessage += '\n' + result.statusNotes.join('\n');
  if (result.issues.length > 0) {
    const parts = ['', 'Catalyst prerequisite check:'];
    for (const i of result.blockers) parts.push(`  ✗ ${i.user}`);
    for (const i of result.warns) parts.push(`  ⚠ ${i.user}`);
    systemMessage += '\n' + parts.join('\n');
  }
  return systemMessage;
}

module.exports = {
  DC_LABELS,
  homeDir,
  readJsonSafe,
  readHookInput,
  dcLabelFromHost,
  parseConfigBins,
  parseConfigBinsJson,
  collectSession,
  runSessionHook,
  bannerWithNotes,
};
