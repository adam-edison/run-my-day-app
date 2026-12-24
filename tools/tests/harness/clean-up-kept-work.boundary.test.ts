import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { cleanUp } from '../../harness/clean-up';
import { makeIssue, Refusal } from '../_fixtures/github/answers';
import { answerGitHub, createHarness } from '../_fixtures/harness/harness';
import {
  commitFile,
  createTicketRepository,
  listBranches,
  mergeIntoMain,
  pushTicketBranch,
} from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

describe('the work that a clean-up keeps', () => {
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
        'Removed the folder of 38-scan. Kept the branch 38-scan. ' +
          "git failed: error: the branch '38-scan' is not fully merged. " +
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

  describe('when a new branch has no ticket', () => {
    it('keeps it with its folder', async () => {
      const harness = await createHarness([]);
      const { folder } = await createTicketRepository(harness);
      const worktree = join(folder, '.claude/worktrees/try-something');
      runGit(folder, ['worktree', 'add', '--quiet', '-b', 'try-something', worktree]);

      const output = await cleanUp(harness, folder);

      expect(output).toBe('Kept try-something, because GitHub has no closed ticket for it.');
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
});
