import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { screenshotSection, withSection } from './body-section.mts';

const BRANCH = 'pr-screenshots';
const ROOT = process.cwd();

const [pullRequest, folderText] = process.argv.slice(2);
if (!/^\d+$/.test(pullRequest ?? '') || !folderText) {
  throw new Error('Usage: tsx publish.mts <pull request number> <folder of png files>');
}

const folder = resolve(folderText);
const fileNames = readdirSync(folder)
  .filter(name => name.toLowerCase().endsWith('.png'))
  .sort();
if (!fileNames.length) {
  throw new Error(`No png files in ${folder}. Save the screenshots there first.`);
}

const repository = gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner']);
const commit = commitScreenshots();
const rawFolder = `https://raw.githubusercontent.com/${repository}/${commit}/${pullRequest}`;
const screenshots = fileNames.map(fileName => ({
  fileName,
  url: `${rawFolder}/${encodeURIComponent(fileName)}`,
}));
updateBody();
screenshots.forEach(({ url }) => console.log(`SCREENSHOT ${url}`));
console.log(`SCREENSHOTS PUBLISHED ${pullRequest} ${commit}`);

function run(cwd: string, command: string, commandArguments: string[]): string {
  const stdio: ['ignore', 'pipe', 'pipe'] = ['ignore', 'pipe', 'pipe'];
  return execFileSync(command, commandArguments, { cwd, encoding: 'utf8', stdio }).trim();
}

function git(cwd: string, commandArguments: string[]): string {
  return run(cwd, 'git', commandArguments);
}

function gh(commandArguments: string[]): string {
  return run(ROOT, 'gh', commandArguments);
}

function startCommit(): string {
  if (git(ROOT, ['ls-remote', '--heads', 'origin', BRANCH])) {
    git(ROOT, ['fetch', '--quiet', 'origin', BRANCH]);
    return git(ROOT, ['rev-parse', 'FETCH_HEAD']);
  }
  const emptyTree = git(ROOT, ['hash-object', '-t', 'tree', '/dev/null']);
  return git(ROOT, ['commit-tree', emptyTree, '-m', `chore: start the ${BRANCH} branch`]);
}

function commitScreenshots(): string {
  const worktree = join(mkdtempSync(join(tmpdir(), `${BRANCH}-`)), 'worktree');
  git(ROOT, ['worktree', 'add', '--quiet', '--detach', worktree, startCommit()]);
  try {
    const target = join(worktree, pullRequest);
    rmSync(target, { recursive: true, force: true });
    mkdirSync(target);
    fileNames.forEach(name => copyFileSync(join(folder, name), join(target, name)));
    git(worktree, ['add', '--all', pullRequest]);
    if (git(worktree, ['status', '--porcelain'])) {
      git(worktree, ['commit', '--quiet', '-m', `chore: add screenshots for #${pullRequest}`]);
    }
    pushScreenshots(worktree);
    return git(worktree, ['rev-parse', 'HEAD']);
  } finally {
    git(ROOT, ['worktree', 'remove', worktree]);
  }
}

function pushScreenshots(worktree: string): void {
  try {
    git(worktree, ['push', '--quiet', 'origin', `HEAD:refs/heads/${BRANCH}`]);
  } catch {
    throw new Error(`Pushing ${BRANCH} failed, likely because another run pushed first. Run again.`);
  }
}

function updateBody(): void {
  const body = gh(['pr', 'view', pullRequest, '--json', 'body', '--jq', '.body']);
  const bodyFile = join(mkdtempSync(join(tmpdir(), 'pr-body-')), 'body.md');
  writeFileSync(bodyFile, withSection(body, screenshotSection(screenshots)));
  gh(['pr', 'edit', pullRequest, '--body-file', bodyFile]);
}
