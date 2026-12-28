#!/usr/bin/env node
// Bumps the unified plugin version in manifest.source.json and syncs it to every
// platform manifest (Claude, Codex, Copilot, Cursor, Antigravity, marketplaces).
// Without a level it is derived from the skill bumps against the base ref:
// a new skill or a MINOR bump gives minor, a MAJOR bump gives major, otherwise patch.
// The bump is computed from the base version, so re-running within a PR is a no-op.
// Usage: node tools/bump-plugin-version.js [patch|minor|major] [--base origin/main]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const baseRef = baseIdx >= 0 ? args[baseIdx + 1] : 'origin/main';
const level = args.find((a, i) => ['patch', 'minor', 'major'].includes(a) && (baseIdx < 0 || i !== baseIdx + 1));

const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const versionOf = (text) => (text.match(/^ {2}version: *"([^"]+)"/m) || [])[1];
const parts = (v) => v.split('.').map(Number);

function derive() {
  const base = git('merge-base', baseRef, 'HEAD').trim();
  const changed = new Set(
    [git('diff', '--name-only', base, '--', 'skills'), git('ls-files', '--others', '--exclude-standard', '--', 'skills')]
      .join('\n')
      .split('\n')
      .map((f) => f.split('/'))
      .filter((p) => p.length > 2)
      .map((p) => p[1])
  );
  let result = null;
  const order = { patch: 0, minor: 1, major: 2 };
  const raise = (l) => { if (result === null || order[l] > order[result]) result = l; };
  for (const skill of changed) {
    const file = `skills/${skill}/SKILL.md`;
    if (!fs.existsSync(path.join(root, file))) { raise('major'); continue; }
    const now = versionOf(fs.readFileSync(path.join(root, file), 'utf8'));
    let old;
    try { old = versionOf(git('show', `${base}:${file}`)); } catch { old = undefined; }
    if (!old) { raise('minor'); continue; }
    const [n, o] = [parts(now), parts(old)];
    raise(n[0] > o[0] ? 'major' : n[1] > o[1] ? 'minor' : 'patch');
  }
  return result;
}

const chosen = level || derive();
if (!chosen) {
  console.log('No skill changes against base; nothing to bump.');
  process.exit(0);
}

const file = path.join(root, 'manifest.source.json');
const src = JSON.parse(fs.readFileSync(file, 'utf8'));
const baseSrc = () => {
  const base = git('merge-base', baseRef, 'HEAD').trim();
  for (const f of ['manifest.source.json', '.claude-plugin/plugin.json']) {
    try { return JSON.parse(git('show', `${base}:${f}`)).version; } catch { /* try next */ }
  }
  return src.version;
};
const publishedPluginVersion = () => {
  let tags = '';
  try { tags = git('tag', '-l', 'v[0-9]*.[0-9]*.[0-9]*'); } catch { tags = ''; }
  const versions = tags.split('\n').map((t) => t.trim()).filter((t) => /^v\d+\.\d+\.\d+$/.test(t)).map((t) => t.slice(1));
  versions.sort((a, b) => {
    const [am, an, ap] = parts(a);
    const [bm, bn, bp] = parts(b);
    return am - bm || an - bn || ap - bp;
  });
  return versions[versions.length - 1] || '';
};
const baseVersion = publishedPluginVersion() || baseSrc();
let [maj, min, pat] = parts(baseVersion);
if (chosen === 'major') { maj++; min = 0; pat = 0; }
else if (chosen === 'minor') { min++; pat = 0; }
else pat++;
const next = `${maj}.${min}.${pat}`;
const cur = parts(src.version);
const target = parts(next);
if (cur.some((v, i) => v !== target[i]) && !(cur[0] > target[0] || (cur[0] === target[0] && (cur[1] > target[1] || (cur[1] === target[1] && cur[2] > target[2]))))) {
  console.log(`plugin version ${src.version} -> ${next} (${chosen}, from base ${baseVersion})`);
  src.version = next;
  fs.writeFileSync(file, JSON.stringify(src, null, 2) + '\n');
} else {
  console.log(`plugin version ${src.version} already covers a ${chosen} bump from base ${baseVersion}`);
}
execFileSync('node', [path.join(__dirname, 'sync-manifests.js')], { cwd: root, stdio: 'inherit' });
