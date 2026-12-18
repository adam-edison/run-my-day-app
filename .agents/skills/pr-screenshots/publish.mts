import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { screenshotSection, withSection } from './body-section.mts';

const BRANCH = 'pr-screenshots';
const ROOT = process.cwd();

const [pullRequest = '', folderText = ''] = process.argv.slice(2);
if (!/^\d+$/.test(pullRequest) || !folderText) {
  throw new Error(
    'Usage: node_modules/.bin/tsx .agents/skills/pr-screenshots/publish.mts ' +
      '<pull request number> <folder of png files>'
  );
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
  const parent = mkdtempSync(join(tmpdir(), `${BRANCH}-`));
  const worktree = join(parent, 'worktree');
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
    removeWorktree(parent, worktree);
  }
}

function removeWorktree(parent: string, worktree: string): void {
  try {
    git(ROOT, ['worktree', 'remove', worktree]);
    rmSync(parent, { recursive: true, force: true });
  } catch {
    console.log(`SCREENSHOTS WORKTREE LEFT ${worktree}: remove it with git worktree remove`);
  }
}

function pushScreenshots(worktree: string): void {
  try {
    git(worktree, ['push', '--quiet', 'origin', `HEAD:refs/heads/${BRANCH}`]);
  } catch (error) {
    const reason = (error as { stderr?: string }).stderr?.trim() ?? String(error);
    throw new Error(`Pushing ${BRANCH} failed. When another run pushed first, run again.\n${reason}`);
  }
}

function updateBody(): void {
  const body = gh(['pr', 'view', pullRequest, '--json', 'body', '--jq', '.body']);
  const parent = mkdtempSync(join(tmpdir(), 'pr-body-'));
  const bodyFile = join(parent, 'body.md');
  writeFileSync(bodyFile, withSection(body, screenshotSection(screenshots)));
  try {
    gh(['pr', 'edit', pullRequest, '--body-file', bodyFile]);
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}
