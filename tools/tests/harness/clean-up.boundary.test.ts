import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { cleanUp } from '../../harness/clean-up';
import { listHeldTickets, withProgressStore } from '../../harness/progress-store';
import { listStreamSessions } from '../../harness/session-store';
import { makeIssue, makePull, Refusal } from '../_fixtures/github/answers';
import { answerGitHub, createHarness } from '../_fixtures/harness/harness';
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

      expect(output).toBe('Removed 38-scan.\nDeleted 38-scan on GitHub.');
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

  describe('when a branch holds work that exists only here', () => {
    it('keeps uncommitted files', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      await writeFile(join(worktree, 'draft.ts'), 'draft');
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, repository.folder);

      expect(output).toBe(
        'Kept 38-scan, because its folder has uncommitted files.\n' +
          'Kept 38-scan on GitHub, because main does not have all its commits.'
      );
      expect(existsSync(join(worktree, 'draft.ts'))).toBe(true);
    });

    it('keeps a commit that is not on GitHub', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      mergeIntoMain(repository, '38-scan');
      await commitFile(worktree, 'late.ts', 'late');
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, repository.folder);

      expect(output).toBe(
        'Kept 38-scan, because it has commits that are not on GitHub.\n' +
          'Deleted 38-scan on GitHub.'
      );
      expect(existsSync(join(worktree, 'late.ts'))).toBe(true);
    });
  });

  describe('when git refuses to delete a branch that is not merged', () => {
    it('keeps it, and gives the command that deletes it', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      const { folder } = repository;
      await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      runGit(folder, ['branch', '--quiet', '--unset-upstream', '38-scan']);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, folder);

      expect(output).toBe(
        'Kept 38-scan, because git says that it is not merged. ' +
          `To delete it, run: git -C ${folder} branch -D 38-scan\n` +
          'Kept 38-scan on GitHub, because main does not have all its commits.'
      );
      expect(listBranches(folder)).toEqual(['38-scan', 'main']);
    });
  });

  describe('when the script runs in the folder of a finished branch', () => {
    it('keeps that branch', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      mergeIntoMain(repository, '38-scan');
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await cleanUp(harness, worktree);

      expect(output).toContain('Kept 38-scan, because this session works in its folder.');
      expect(existsSync(worktree)).toBe(true);
    });
  });

  describe('when GitHub does not know the ticket of a branch', () => {
    it('keeps the branch on GitHub', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      runGit(repository.folder, ['push', '--quiet', 'origin', 'main:refs/heads/38-scan']);
      answerGitHub(harness, { 'issues/38': new Refusal(404, 'Not Found') });

      const output = await cleanUp(harness, repository.folder);

      expect(output).toBe('There was nothing to clean up.');
      expect(listBranches(repository.gitHubFolder)).toEqual(['38-scan', 'main']);
    });
  });

  describe('when the main folder has uncommitted files', () => {
    it('names them, and changes nothing', async () => {
      const harness = await createHarness([]);
      const repository = await createTicketRepository(harness);
      const { folder } = repository;
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      mergeIntoMain(repository, '38-scan');
      await writeFile(join(folder, 'draft.ts'), 'draft');
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const cleaning = cleanUp(harness, folder);

      await expect(cleaning).rejects.toThrow(
        `${folder} has uncommitted files, so nothing was cleaned up:\ndraft.ts`
      );
      expect(existsSync(worktree)).toBe(true);
      expect(listBranches(repository.gitHubFolder)).toEqual(['38-scan', 'main']);
    });
  });

  describe('when the tickets of two streams are closed', () => {
    it('frees the other stream, and only reports the stream that runs the script', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 39: 'Play music' },
        { macMini: 0, macBookPro: 2 }
      );
      const { folder } = await createTicketRepository(harness);
      const sessions = withProgressStore(harness.databasePath, listStreamSessions);
      const own = sessions.find(session => session.stream === 1);
      vi.stubEnv('RUN_MY_DAY_STREAM_TAG', own?.tag);
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });
      answerGitHub(harness, {
        'issues/38': makeIssue(38, { state: 'closed' }),
        'issues/39': makeIssue(39, { state: 'closed' }),
      });

      const output = await cleanUp(harness, folder);

      expect(output).toBe(
        'Stream 1 still holds #38, which is closed. Freeing it ends this session. To free it, ' +
          'run: node_modules/.bin/tsx tools/harness/run-harness-free.script.ts 1\n' +
          'Stream 2 is free. It held #39.'
      );
      expect(withProgressStore(harness.databasePath, listHeldTickets)).toEqual([
        { stream: 1, ticketNumber: 38, ticketTitle: 'Scan folders' },
      ]);
    });
  });
});
