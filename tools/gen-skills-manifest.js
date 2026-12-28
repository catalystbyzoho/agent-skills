#!/usr/bin/env node
// Generates skills-manifest.json: the catalog an MCP server needs to serve these skills
// through the io.modelcontextprotocol/skills extension (skills/list, skills/get).
// Each entry lists SKILL.md and every supporting file with its skill:// URI, sha256 digest
// and byte size. Also validates the rules the extension puts on skills.
// Usage: node tools/gen-skills-manifest.js [--check]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const skillsDir = path.join(root, 'skills');
const target = path.join(root, 'skills-manifest.json');
const check = process.argv.includes('--check');
const errors = [];

const unquote = (v) => {
  v = v.trim();
  if (v.startsWith('"') && v.endsWith('"')) return JSON.parse(v);
  if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  return v;
};

// Minimal parser for the frontmatter used here: scalar keys and one-level nested maps.
function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!m) return null;
  const out = {};
  let nested = null;
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = line.match(/^(\s*)([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) return null;
    if (kv[1]) {
      if (!nested) return null;
      out[nested][kv[2]] = unquote(kv[3]);
    } else if (kv[3] === '') {
      nested = kv[2];
      out[nested] = {};
    } else {
      nested = null;
      out[kv[2]] = unquote(kv[3]);
    }
  }
  return out;
}

const listFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(p) : [p];
  });

const allMarkdown = listFiles(skillsDir).filter((f) => f.endsWith('.md'));
const skills = [];
for (const name of fs.readdirSync(skillsDir).sort()) {
  const dir = path.join(skillsDir, name);
  if (!fs.statSync(dir).isDirectory()) continue;
  const skillFile = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(skillFile)) {
    errors.push(`${name}: missing SKILL.md`);
    continue;
  }
  const body = fs.readFileSync(skillFile, 'utf8');
  const frontmatter = parseFrontmatter(body);
  if (!frontmatter || !frontmatter.name || !frontmatter.description) {
    errors.push(`${name}: SKILL.md needs YAML frontmatter with name and description`);
    continue;
  }
  if (frontmatter.name !== name) {
    errors.push(`${name}: frontmatter name "${frontmatter.name}" must match the folder name`);
  }

  const files = listFiles(dir)
    .map((f) => path.relative(dir, f).split(path.sep).join('/'))
    .sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a.localeCompare(b)));

  for (const rel of files.filter((f) => f.startsWith('references/'))) {
    const self = path.join(dir, rel);
    const referenced = allMarkdown.some((f) => f !== self && fs.readFileSync(f, 'utf8').includes(path.basename(rel)));
    if (!referenced) errors.push(`${name}: ${rel} is not referenced by any other skill file`);
  }

  skills.push({
    uri: `skill://${name}/SKILL.md`,
    frontmatter,
    resources: files.map((rel) => {
      const buf = fs.readFileSync(path.join(dir, rel));
      return {
        uri: `skill://${name}/${rel}`,
        digest: `sha256:${crypto.createHash('sha256').update(buf).digest('hex')}`,
        size: buf.length,
      };
    }),
  });
}

if (errors.length) {
  errors.forEach((e) => console.error(e));
  process.exit(1);
}

const expected = JSON.stringify({ skills }, null, 2) + '\n';
if (check) {
  const actual = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  if (actual !== expected) {
    console.error('out of sync: skills-manifest.json (run node tools/gen-skills-manifest.js)');
    process.exit(1);
  }
  console.log(`skills-manifest.json in sync (${skills.length} skills)`);
} else {
  fs.writeFileSync(target, expected);
  console.log(`updated skills-manifest.json (${skills.length} skills)`);
}
