import { describe, expect, it } from 'vitest';

import { openPullRequest, type RunGitHub } from '../open-pull-request';

const PULL_REQUEST_URL = 'https://github.com/owner/repository/pull/7';

describe('when GitHub opens the pull request', () => {
  it('asks CodeRabbit for a review', () => {
    const commands: string[][] = [];
    const runGitHub: RunGitHub = commandArgs => {
      commands.push(commandArgs);
      return `${PULL_REQUEST_URL}\n`;
    };

    openPullRequest(runGitHub, ['--title', 'feat: add routines', '--body', 'Adds routines']);

    expect(commands).toEqual([
      ['pr', 'create', '--title', 'feat: add routines', '--body', 'Adds routines'],
      ['pr', 'comment', PULL_REQUEST_URL, '--body', '@coderabbitai review'],
    ]);
  });
});

describe('when GitHub cannot open the pull request', () => {
  it('stops at the failed command', () => {
    const runGitHub: RunGitHub = commandArgs => {
      const command = commandArgs.join(' ');
      throw new Error(`failed: ${command}`);
    };
    const openFailingPullRequest = (): string => openPullRequest(runGitHub, ['--fill']);

    expect(openFailingPullRequest).toThrow('failed: pr create --fill');
  });
});
