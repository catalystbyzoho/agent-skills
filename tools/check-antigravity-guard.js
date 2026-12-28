#!/usr/bin/env node
'use strict';

const { execFileSync } = require('child_process');
const guard = require.resolve('../platforms/antigravity/hooks/pre-tool-guard.mjs');
const cases = {
  ask: [
    'catalyst deploy', 'catalyst deploy --yes', 'catalyst --project myapp deploy --yes',
    'catalyst slate rollback web --yes', 'catalyst datastore import t.csv --remote=production --yes',
    'catalyst project import x.zip', 'catalyst slate env unset web COLOR',
    'catalyst functions config f --memory 512', 'catalyst api-gateway enable --yes',
    'catalyst api-gateway enable --yes --json', 'catalyst api-gateway pull --yes',
    'catalyst slate add --git org/web --name web --yes', 'catalyst project reset',
    'catalyst config delete node22.bin', 'catalyst completion install bash',
    'catalyst appsail deploy api --command --dry-run', 'catalyst functions:deploy --dry-run',
    'catalyst project export --yes', 'catalyst datastore export --yes', 'catalyst appsail unlink web',
    'catalyst slate unlink web', 'catalyst api-gateway disable', 'catalyst codelib install',
    'catalyst functions:delete f', 'zcatalyst ds:import t.csv', 'catalyst unknown list',
    'catalyst slate delete --dry-run', 'catalyst project import x.zip --dry-run',
    'catalyst deploy -- --dry-run', 'catalyst deploy --project --dry-run',
    'npx -c "catalyst deploy"', 'npx --call="catalyst deploy"', 'catalyst>deploy.log deploy',
    'echo ok && cata"lyst" deploy', 'catalyst status; catalyst deploy --yes',
    'npx zcatalyst-cli deploy', 'npx catalyst deploy', 'npx -y zcatalyst-cli@2 deploy --yes',
    'npx --package=zcatalyst-cli catalyst deploy', 'pnpm exec catalyst deploy',
    '(catalyst deploy)', 'echo $(catalyst deploy)', 'eval "catalyst deploy"',
    'bash -lc "catalyst deploy"', 'echo "$(catalyst deploy)"', 'echo `catalyst deploy`',
    'env REGION=in catalyst deploy', 'env -i PATH=/bin catalyst deploy', 'REGION=in catalyst deploy',
    'echo ok && catalyst deploy', 'echo ok || catalyst deploy', 'echo ok | catalyst deploy',
    'echo ok; catalyst deploy', 'catalyst status && catalyst functions deploy',
    'catalyst deploy\ncatalyst status', 'catalyst deploy && catalyst --help',
    'cmd /c "catalyst.cmd deploy"', 'powershell -Command "catalyst deploy"',
    'catalyst status && npx -y zcatalyst-cli@2 deploy', 'catalyst status; catalyst update',
    'catalyst.ps1 deploy', 'echo ok & catalyst.cmd deploy', 'catalyst.CMD deploy',
    '"C:\\Program Files\\Catalyst\\catalyst.cmd" deploy', '& "C:\\Program Files\\nodejs\\catalyst.cmd" deploy',
    'echo "ok \\"" && catalyst deploy', 'catalyst "status', 'catalyst $ACTION',
    'time -p catalyst deploy', 'command -p catalyst deploy', 'sudo -u me catalyst deploy',
    'node node_modules/zcatalyst-cli/lib/bin/catalyst.js deploy', 'catalyst agents install --yes',
    'find . -exec catalyst deploy \\;', 'xargs catalyst deploy',
  ],
  allow: [
    'git commit -m "docs: catalyst deploy guide"', 'cat catalyst.json', 'cd catalyst-app',
    'grep catalyst README.md', 'echo ok # docs; catalyst deploy', 'echo "say \\"; catalyst deploy; \\""',
    'catalyst help functions deploy', 'catalyst deploy --help', 'catalyst --version', 'catalyst -v',
    'catalyst apig:status', 'catalyst iac:status', 'catalyst config:list', 'catalyst token:list',
    'catalyst functions list', 'catalyst appsail logs api', 'catalyst slate logs web',
    'catalyst api-gateway status', 'catalyst runtimes list', 'catalyst project status import',
    'echo $(pwd) && catalyst status', 'echo $(catalyst status)', 'npx -c "catalyst status"',
    'catalyst whoami', 'catalyst status --json', 'catalyst project list', 'catalyst project:list',
    'catalyst functions logs f --remote=production', 'catalyst ds:status import 42',
    'catalyst config list --json', 'catalyst config:get java17.bin', 'catalyst config get node22.bin',
    'catalyst serve', 'catalyst appsail serve', 'catalyst completion bash', 'catalyst slate env list',
    'catalyst deploy --dry-run', 'catalyst deploy --dry-run --ignore-scripts --json',
    'catalyst functions deploy f --dry-run', 'catalyst appsail deploy api --dry-run',
    'catalyst api-gateway deploy --dry-run', 'catalyst slate deploy web --remote=production --dry-run',
    'catalyst self-update --dry-run', 'catalyst agents status', 'catalyst agents install --dry-run',
    'npx -p zcatalyst-cli catalyst status', 'time -p catalyst status', 'catalyst status && catalyst -p p functions list',
    'env REGION=in catalyst status', 'pnpm exec catalyst status', 'npx -y zcatalyst-cli@2 status',
    '& "C:\\Program Files\\nodejs\\catalyst.cmd" status',
  ],
};

let count = 0;
function check(input, expected) {
  const output = execFileSync(process.execPath, [guard], { input, encoding: 'utf8' });
  if (JSON.parse(output).decision !== expected) {
    console.error('Expected', expected, 'for', input);
    process.exitCode = 1;
  }
  count++;
}
for (const [decision, commands] of Object.entries(cases)) {
  for (const CommandLine of commands) check(JSON.stringify({ toolCall: { args: { CommandLine } } }), decision);
}
check('{', 'ask');
check('{}', 'ask');
if (!process.exitCode) console.log('ok Antigravity guard (' + count + ' cases)');
