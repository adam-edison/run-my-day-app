import { existsSync } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { cleanUp } from '../../harness/clean-up';
import { listHeldTickets, withProgressStore } from '../../harness/progress-store';
import { makeIssue, makePull } from '../_fixtures/github/answers';
import { answerGitHub, createHarness, findFakeSession } from '../_fixtures/harness/harness';
import { startWithTickets } from '../_fixtures/harness/started-harness';
import {
  commitFile,
  createTicketRepository,
  listBranches,
  mergeIntoMain,
  pushTicketBranch,
} from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

describe('cleaning up finished work', () => {
  describe('when a ticket is closed and its branch is merged', () => {
    it('removes the branch here and on GitHub, and its folder', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      runGit(repository.folder, ['worktree', 'lock', worktree]);
      mergeIntoMain(repository, '38-scan');
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, repository.folder);

      expect(output).toBe(
        'Removed the folder of 38-scan. Removed 38-scan.\nDeleted 38-scan on GitHub.'
      );
      expect(existsSync(worktree)).toBe(false);
      expect(listBranches(repository.folder)).toEqual(['main']);
      expect(listBranches(repository.gitHubFolder)).toEqual(['main']);
    });
  });

  describe('when the newest main has other packages', () => {
    it('installs them in the main folder', async () => {
      const harness = await createHarness([]);
      const { folder } = await createTicketRepository(harness);
      await commitFile(folder, 'package-lock.json', '{}');
      runGit(folder, ['push', '--quiet', 'origin', 'main']);
      runGit(folder, ['reset', '--quiet', '--hard', 'HEAD~1']);

      await cleanUp(harness, folder);

      expect(existsSync(join(folder, 'package-lock.json'))).toBe(true);
      expect(existsSync(join(folder, 'node_modules/.package-lock.json'))).toBe(true);
    });
  });

  describe('when a reference branch of a closed ticket is merged', () => {
    it('deletes it on GitHub', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      runGit(repository.folder, ['push', '--quiet', 'origin', 'main:refs/heads/reference/38-scan']);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, repository.folder);

      expect(output).toBe('Deleted reference/38-scan on GitHub.');
      expect(listBranches(repository.gitHubFolder)).toEqual(['main']);
    });
  });

  it.each([
    {
      situation: 'has an open pull request',
      answers: {
        'issues/38': makeIssue(38, { state: 'closed' }),
        pulls: [makePull(801, { head: { ref: '38-scan', sha: 'abc123' } })],
      },
      output: 'Kept 38-scan, because it has an open pull request.',
    },
    {
      situation: 'belongs to an open ticket',
      answers: { 'issues/38': makeIssue(38) },
      output: 'Kept 38-scan, because its ticket is open.',
    },
  ])('keeps a merged branch that $situation', async ({ answers, output }) => {
    const harness = await createHarness([]);
    const repository = await createTicketRepository(harness);
    await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
    mergeIntoMain(repository, '38-scan');
    answerGitHub(harness, answers);

    const printed = await cleanUp(harness, repository.folder);

    expect(printed).toBe(output);
    expect(listBranches(repository.folder)).toEqual(['38-scan', 'main']);
    expect(listBranches(repository.gitHubFolder)).toEqual(['38-scan', 'main']);
  });

  describe('when GitHub refuses to delete one branch', () => {
    it('gives the reason, and still deletes the others', async () => {
      const harness = await createHarness([]);
      const { folder, gitHubFolder } = await createTicketRepository(harness);
      const branches = ['main:refs/heads/38-scan', 'main:refs/heads/39-play'];
      runGit(folder, ['push', '--quiet', 'origin', ...branches]);
      const hook = '#!/bin/sh\n[ "$1" != refs/heads/38-scan ]\n';
      await writeFile(join(gitHubFolder, 'hooks/update'), hook, { mode: 0o755 });
      answerGitHub(harness, {
        'issues/38': makeIssue(38, { state: 'closed' }),
        'issues/39': makeIssue(39, { state: 'closed' }),
      });

      const output = await cleanUp(harness, folder);

      expect(output).toContain('38-scan was not deleted on GitHub. git failed: ');
      expect(output).toContain('Deleted 39-play on GitHub.');
      expect(listBranches(gitHubFolder)).toEqual(['38-scan', 'main']);
    });
  });

  describe('when a stream holds a closed ticket', () => {
    it('leaves the stream and its session alone', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, { macMini: 0, macBookPro: 1 });
      const { folder } = await createTicketRepository(harness);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, folder);

      const { pid } = await findFakeSession(harness, '#38 Scan folders');
      expect(output).toBe('There was nothing to clean up.');
      expect(pid).toBeTypeOf('number');
      expect(withProgressStore(harness.databasePath, listHeldTickets)).toEqual([
        { stream: 1, ticketNumber: 38, ticketTitle: 'Scan folders' },
      ]);
    });
  });

  describe('when a file is missing from the main folder', () => {
    it('still removes a finished branch', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      mergeIntoMain(repository, '38-scan');
      await rm(join(repository.folder, 'scan.ts'));
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, repository.folder);

      expect(output).toContain('Removed 38-scan.');
    });
  });

  describe('when files are missing from the folder of a finished branch', () => {
    it('removes the folder', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      mergeIntoMain(repository, '38-scan');
      await rm(join(worktree, 'scan.ts'));
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, repository.folder);

      expect(output).toContain('Removed the folder of 38-scan. Removed 38-scan.');
      expect(existsSync(worktree)).toBe(false);
    });
  });
});
