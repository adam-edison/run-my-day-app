import { execFileSync } from 'node:child_process';

import { openPullRequest } from './open-pull-request';

const FIRST_COMMAND_ARG = 2;

function runGitHub(commandArgs: string[]): string {
  return execFileSync('gh', commandArgs, {
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'inherit'],
  });
}

const pullRequestArgs = process.argv.slice(FIRST_COMMAND_ARG);
const pullRequestUrl = openPullRequest(runGitHub, pullRequestArgs);
process.stdout.write(`${pullRequestUrl}\n`);
