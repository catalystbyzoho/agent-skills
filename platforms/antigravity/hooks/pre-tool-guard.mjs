#!/usr/bin/env node
// Only allow known reads. CLI 2.x command and preview flags come from docs/cli/v2.
import { readFileSync } from 'node:fs';

const cli = /^(?:z?catalyst|zcatalyst-cli)(?:@[^/\\\s]+)?$/i;
const basename = word => word.replace(/^.*[\\/]/, '').replace(/\.(cmd|exe|bat|ps1|[cm]?js)$/i, '');
const mentionsCli = text => /\b(?:z?catalyst|zcatalyst-cli)\b/i.test(text);

// A flag used as an option value is not a request for help or a preview.
const valueFlags = new Set([
  '-p', '--project', '--org', '--dc', '--token', '--api-key', '--only', '--except', '--memory',
  '--name', '--branch', '--build-path', '--command', '--commit', '--platform', '--port',
  '--source', '--stack', '--tag', '-m',
]);

function readOnly(args) {
  const words = [];
  let preview = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') break;
    if (valueFlags.has(arg)) {
      i++;
      continue;
    }
    if (['--help', '-h', '--version', '-v'].includes(arg)) return true;
    if (arg === '--dry-run') preview = true;
    if (!arg.startsWith('-')) words.push(arg);
  }
  const [first, second, third] = words;
  if (preview && (first === 'deploy' || first === 'self-update' || first === 'agents' ||
      (['functions', 'appsail', 'api-gateway', 'slate'].includes(first) && second === 'deploy'))) return true;

  // CLI 1.x uses a colon between command and subcommand.
  const name = first?.includes(':') ? first.replaceAll(':', ' ') : words.slice(0, 2).join(' ');
  if (['help', 'whoami', 'status', 'commands', 'serve'].includes(first)) return true;
  if (first === 'completion') return !second || ['bash', 'zsh', 'fish', 'powershell'].includes(second);
  if (name === 'slate env') return third === 'list';
  return [
    'agents status', 'config get', 'config list', 'project list', 'project status', 'runtimes list',
    'datastore status', 'api-gateway status', 'ds status', 'apig status', 'iac status', 'token list',
    'functions serve', 'functions list', 'functions logs', 'appsail serve', 'appsail list',
    'appsail logs', 'slate serve', 'slate list', 'slate logs', 'slate history', 'slate env list',
  ].includes(name);
}

function needsConfirmation(words) {
  while (words.length) {
    const word = words.shift();
    const bin = basename(word).toLowerCase();
    if (/^[A-Za-z_]\w*=/.test(word)) continue;
    if (cli.test(bin)) return !readOnly(words);
    if (/[<>]/.test(word) && mentionsCli(word)) return true;
    if (['sh', 'bash', 'zsh', 'cmd', 'powershell', 'pwsh', 'eval'].includes(bin)) {
      if (bin !== 'eval' && /^[-/]/.test(words[0])) words.shift();
      return risky(words.join(' '));
    }
    if (['env', 'sudo', 'command', 'time', 'nohup', 'nice', 'noglob', 'exec',
         'npx', 'bunx', 'pnpm', 'npm', 'yarn', 'dlx', 'if', 'then', 'else', 'do', '!'].includes(bin)) {
      while (words[0]?.startsWith('-')) {
        const flag = words.shift();
        if (flag === '-c' || flag === '--call') return risky(words.join(' '));
        if (flag.startsWith('--call=')) return risky(flag.slice(7));
        const takesValue = /^(npx|bunx|pnpm|npm|yarn|dlx)$/.test(bin) ? ['--package', '-p', '-C', '--cwd'] : ['-u', '-C'];
        if (takesValue.includes(flag)) words.shift();
      }
      continue;
    }
    // An ordinary argument or a quoted commit message is not an invocation.
    if (/^(git|echo|printf|grep|rg|cat|cd|ls|type|which)$/.test(bin)) return false;
    return words.some(arg => cli.test(basename(arg)) || /\bz?catalyst(?:-cli)?\s/.test(arg));
  }
  return false;
}

function risky(text) {
  let words = [], word = '', quote = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // Unquoted parentheses already delimit commands below.
    if (quote !== "'" && (ch === '\x60' || (quote && text.startsWith('$(', i)))) {
      const end = text.indexOf(ch === '\x60' ? ch : ')', i + 1);
      if (end < 0) return mentionsCli(text);
      const nested = text.slice(i + (ch === '\x60' ? 1 : 2), end);
      if (nested.includes('(') && mentionsCli(text)) return true;
      if (risky(nested)) return true;
      i = end;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = '';
      else if (quote === '"' && ch === '\\' && text[i + 1] === '"') word += text[++i];
      else word += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '#' && !word) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i++;
    } else if (/[\s;|&()]/.test(ch)) {
      if (word) words.push(word);
      word = '';
      if (/[;\n|&()]/.test(ch)) {
        if (needsConfirmation(words)) return true;
        words = [];
      }
    } else {
      word += ch;
    }
  }
  if (word) words.push(word);
  return (quote && mentionsCli(text)) || needsConfirmation(words);
}

let ask = true;
try {
  const command = JSON.parse(readFileSync(0, 'utf8')).toolCall.args.CommandLine;
  if (typeof command === 'string') ask = risky(command);
} catch {
  // Unreadable input requires confirmation.
}
process.stdout.write(JSON.stringify(ask
  ? { decision: 'ask', reason: 'Confirm the Catalyst command, project, data center and environment first.' }
  : { decision: 'allow' }));
