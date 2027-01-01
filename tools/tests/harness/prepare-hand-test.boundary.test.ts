import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { prepareHandTest } from '../../harness/prepare-hand-test';
import { makePull } from '../_fixtures/github/answers';
import { answerGitHub, createHarness } from '../_fixtures/harness/harness';
import { listLoggedChecks, runWithLoggedChecks } from '../_fixtures/harness/logged-checks';
import {
  commitFile,
  createTicketRepository,
  pushTicketBranch,
} from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

const STATIC_CHECKS = [
  'run format:check',
  'run lint:check',
  'run typecheck',
  'run unused:check',
  'run duplicates:check',
];

describe('preparing a branch for a hand test', () => {
  describe('when it merges main and every check passes', () => {
    it('merges main, runs the checks and the tests of the branch, pushes, and reports', async () => {
      const harness = await runWithLoggedChecks(await createHarness([]));
      const repository = await createTicketRepository(harness);
      const { folder, gitHubFolder } = repository;
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      await commitFile(folder, 'packages/core/tests/play.unit.test.ts', 'from main');
      runGit(folder, ['push', '--quiet', 'origin', 'main']);
      const pull = makePull(801, { head: { ref: '38-scan', sha: 'abc123' } });
      answerGitHub(harness, { pulls: [pull], 'pulls/801': pull });

      const output = await prepareHandTest(harness, worktree, { mergesMain: true });

      const commit = runGit(worktree, ['rev-parse', '--short', 'HEAD']).trim();
      expect(output).toBe(
        [
          `Pushed 38-scan at ${commit}, with the newest main.`,
          'Passed: format:check, lint:check, typecheck, unused:check, duplicates:check, tests',
          'Pull request #801 can merge.',
        ].join('\n')
      );
      expect(await listLoggedChecks(harness)).toEqual(['install', ...STATIC_CHECKS, 'harness']);
      expect(runGit(gitHubFolder, ['rev-parse', '--short', '38-scan']).trim()).toBe(commit);
      expect(runGit(worktree, ['branch', '--contains', 'main'])).toContain('38-scan');
    });
  });

  describe('when it does not merge main', () => {
    it('checks and pushes the branch without the newest main, even when both conflict', async () => {
      const harness = await runWithLoggedChecks(await createHarness([]));
      const repository = await createTicketRepository(harness);
      const { folder, gitHubFolder } = repository;
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'branch' });
      await commitFile(folder, 'scan.ts', 'main');
      runGit(folder, ['push', '--quiet', 'origin', 'main']);
      await commitFile(worktree, 'fix.ts', 'fix');

      const output = await prepareHandTest(harness, worktree, { mergesMain: false });

      const commit = runGit(worktree, ['rev-parse', '--short', 'HEAD']).trim();
      expect(output).toBe(
        [
          `Pushed 38-scan at ${commit}.`,
          'Passed: format:check, lint:check, typecheck, unused:check, duplicates:check, tests',
          'The branch has no open pull request.',
        ].join('\n')
      );
      expect(await listLoggedChecks(harness)).toEqual(['install', ...STATIC_CHECKS, 'harness']);
      expect(runGit(gitHubFolder, ['rev-parse', '--short', '38-scan']).trim()).toBe(commit);
      expect(runGit(worktree, ['branch', '--contains', 'main'])).not.toContain('38-scan');
    });
  });

  describe('when it merges main and main conflicts with the branch', () => {
    it('names the files, leaves the merge open, and pushes nothing', async () => {
      const harness = await runWithLoggedChecks(await createHarness([]));
      const repository = await createTicketRepository(harness);
      const { folder, gitHubFolder } = repository;
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'branch' });
      await commitFile(folder, 'scan.ts', 'main');
      runGit(folder, ['push', '--quiet', 'origin', 'main']);
      const pushedCommit = runGit(gitHubFolder, ['rev-parse', '38-scan']);

      const preparing = prepareHandTest(harness, worktree, { mergesMain: true });

      await expect(preparing).rejects.toThrow(
        'The newest main conflicts with this branch, and the merge is still open. ' +
          'Resolve these files, commit, and run this script again:\nscan.ts'
      );
      expect(runGit(worktree, ['status', '--porcelain'])).toBe('AA scan.ts\n');
      expect(await listLoggedChecks(harness)).toEqual([]);
      expect(runGit(gitHubFolder, ['rev-parse', '38-scan'])).toBe(pushedCommit);
    });
  });

  it.each([
    {
      check: 'lint:check',
      program: 'lint:check',
      logName: 'lint-check.log',
      lastCheck: 'run duplicates:check',
    },
    {
      check: 'tests',
      program: 'run-harness-test.script.ts',
      logName: 'tests.log',
      lastCheck: 'harness',
    },
  ])(
    'names $check and its output when it fails, and pushes nothing',
    async ({ check, program, logName, lastCheck }) => {
      const harness = await runWithLoggedChecks(await createHarness([]), program);
      const repository = await createTicketRepository(harness);
      const worktree = await pushTicketBranch(repository, '38-scan', {});
      await commitFile(worktree, 'scan.unit.test.ts', 'unit');
      const pushedCommit = runGit(repository.gitHubFolder, ['rev-parse', '38-scan']);

      const preparing = prepareHandTest(harness, worktree, { mergesMain: false });

      const logPath = join(worktree, 'working-files/38', logName);
      await expect(preparing).rejects.toThrow(
        'These checks did not pass, so nothing was pushed. Each file has the full output:\n' +
          `${check}: ${logPath}`
      );
      expect(await readFile(logPath, 'utf8')).toBe(`The full output of ${program}\n`);
      expect((await listLoggedChecks(harness)).at(-1)).toBe(lastCheck);
      expect(runGit(repository.gitHubFolder, ['rev-parse', '38-scan'])).toBe(pushedCommit);
    }
  );

  describe('when the branch has uncommitted files', () => {
    it('names them, and does nothing', async () => {
      const harness = await runWithLoggedChecks(await createHarness([]));
      const repository = await createTicketRepository(harness);
      const worktree = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      await writeFile(join(worktree, 'scan.ts'), 'changed');

      const preparing = prepareHandTest(harness, worktree, { mergesMain: false });

      await expect(preparing).rejects.toThrow(
        'Commit these files, and run this script again. Nothing was pushed:\nscan.ts'
      );
      expect(await listLoggedChecks(harness)).toEqual([]);
    });
  });

  describe('when the folder is on main', () => {
    it('does nothing', async () => {
      const harness = await runWithLoggedChecks(await createHarness([]));
      const { folder } = await createTicketRepository(harness);

      const preparing = prepareHandTest(harness, folder, { mergesMain: false });

      await expect(preparing).rejects.toThrow(`${folder} is not on the branch of a ticket`);
      expect(await listLoggedChecks(harness)).toEqual([]);
    });
  });
});
