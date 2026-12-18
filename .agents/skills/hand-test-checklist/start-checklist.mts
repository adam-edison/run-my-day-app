import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, openSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const logFile = '/tmp/test-copy/checklist-server.log';

function git(...gitArguments: string[]): string {
  return execFileSync('git', ['-C', root, ...gitArguments], { encoding: 'utf8' }).trim();
}

const changes = git('status', '--porcelain');
if (changes) {
  console.error(`The main checkout has uncommitted changes, so it stays where it is:\n${changes}`);
  console.error(`Commit or remove them in ${root}, then run npm run checklist again.`);
  process.exit(1);
}

const lockBefore = git('rev-parse', 'HEAD:package-lock.json');
git('fetch', '--quiet', '--prune', 'origin');
git('switch', '--quiet', '--detach', 'origin/main');
console.log(`Main checkout on ${git('log', '--oneline', '-1')}`);

if (git('rev-parse', 'HEAD:package-lock.json') !== lockBefore) {
  console.log('package-lock.json changed, so packages are reinstalled.');
  execFileSync('npm', ['ci'], { cwd: root, stdio: 'inherit' });
}

mkdirSync('/tmp/test-copy', { recursive: true });
const log = openSync(logFile, 'a');
console.log(`Checklist server starting at http://localhost:3099, logging to ${logFile}`);
const server = spawn(
  `${root}/node_modules/.bin/tsx`,
  ['.agents/skills/hand-test-checklist/checklist-server.mts'],
  { cwd: root, stdio: ['ignore', log, log] }
);
server.on('exit', code => process.exit(code ?? 0));
process.on('SIGINT', () => server.kill('SIGINT'));
process.on('SIGTERM', () => server.kill('SIGTERM'));
