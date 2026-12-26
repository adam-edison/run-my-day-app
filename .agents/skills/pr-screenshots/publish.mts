import { execFileSync } from 'node:child_process';
import { globSync } from 'node:fs';

import { screenshotAddresses, screenshotSection, withSection } from './body-section.mts';

const [pullRequest = '', folder = ''] = process.argv.slice(2);
if (!/^\d+$/.test(pullRequest) || folder === '') {
  throw new Error(
    'Usage: node_modules/.bin/tsx .agents/skills/pr-screenshots/publish.mts ' +
      '<pull request number> <folder of the screenshots>'
  );
}

const paths = globSync(`${folder}/*.png`).sort();
if (!paths.length) {
  throw new Error(`${folder} has no screenshots. Take them first.`);
}

const newBody = withSection(readBody(), screenshotSection(paths));
const attachments = paths.flatMap(path => ['--attach', path]);
gh(['pr', 'edit', pullRequest, '--body-file', '-', ...attachments], newBody);

const addresses = screenshotAddresses(readBody());
addresses.forEach(address => console.log(`SCREENSHOT ${address}`));
if (addresses.length !== paths.length) {
  throw new Error(
    `The description shows ${addresses.length} of ${paths.length} screenshots. Run this command again.`
  );
}
console.log(`SCREENSHOTS PUBLISHED ${pullRequest}`);

function readBody(): string {
  return gh(['pr', 'view', pullRequest, '--json', 'body', '--jq', '.body']).trimEnd();
}

function gh(commandArguments: string[], input = ''): string {
  return execFileSync('gh', commandArguments, { encoding: 'utf8', input });
}
