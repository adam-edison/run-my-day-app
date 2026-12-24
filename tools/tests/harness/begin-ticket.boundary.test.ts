import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { beginTicket } from '../../harness/begin-ticket';
import { makeIssue } from '../_fixtures/github/answers';
import { listChanges, PROJECT_ITEMS_PATH } from '../_fixtures/github/connected-github';
import { answerGitHub, createHarness, findFakeGitHub } from '../_fixtures/harness/harness';
import { makeBuildOrder, makeProjectItem } from '../_fixtures/harness/project-items';
import {
  commitFile,
  createTicketRepository,
  listBranches,
  pushTicketBranch,
} from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

describe('beginning a ticket', () => {
  describe('when the ticket has no branch', () => {
    it('sets it to In Progress, and gives it a branch and a folder', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const { folder, gitHubFolder } = await createTicketRepository(harness);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { title: "Scan the user's folders" }) });

      const output = await beginTicket(harness, folder, '38');

      const workFolder = join(folder, '.claude/worktrees/38-scan-the-users-folders');
      expect(output).toBe(
        "#38 Scan the user's folders is In Progress.\n" +
          'Branch: 38-scan-the-users-folders\n' +
          `Folder: ${workFolder}`
      );
      expect(listChanges(findFakeGitHub(harness))).toEqual([
        {
          method: 'PATCH',
          path: `${PROJECT_ITEMS_PATH}/9038`,
          body: { fields: [{ id: 7, value: 'in-progress-option' }] },
        },
      ]);
      expect(listBranches(gitHubFolder)).toEqual(['38-scan-the-users-folders', 'main']);
      expect(runGit(workFolder, ['status', '--short', '--branch'])).toBe(
        '## 38-scan-the-users-folders...origin/38-scan-the-users-folders\n'
      );
      expect(existsSync(join(workFolder, 'node_modules/.package-lock.json'))).toBe(true);
    });
  });

  describe('when the ticket was begun before', () => {
    it('gives the same folder, and changes nothing', async () => {
      const ticket = { number: 38, title: 'Scan folders', milestone: '3. Alpha 0', labels: [] };
      const harness = await createHarness([makeProjectItem({ ...ticket, status: 'In Progress' })]);
      const { folder } = await createTicketRepository(harness);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { title: 'Scan folders' }) });
      const firstOutput = await beginTicket(harness, folder, '38');
      const branches = runGit(folder, ['for-each-ref']);

      const output = await beginTicket(harness, folder, '#38');

      expect(output).toBe(firstOutput);
      expect(runGit(folder, ['for-each-ref'])).toBe(branches);
      expect(listChanges(findFakeGitHub(harness))).toEqual([]);
    });
  });

  describe('when the branch of the ticket is only on GitHub', () => {
    it('opens that branch with its commits', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const repository = await createTicketRepository(harness);
      const { folder } = repository;
      const oldFolder = await pushTicketBranch(repository, '38-old-title', { 'scan.ts': 'scan' });
      runGit(folder, ['worktree', 'remove', oldFolder]);
      runGit(folder, ['branch', '--quiet', '-D', '38-old-title']);

      const output = await beginTicket(harness, folder, '38');

      const workFolder = join(folder, '.claude/worktrees/38-old-title');
      expect(output).toContain(`Branch: 38-old-title\nFolder: ${workFolder}`);
      expect(existsSync(join(workFolder, 'scan.ts'))).toBe(true);
    });
  });

  describe('when the branch here is older than the branch on GitHub', () => {
    it('moves the branch here forward', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const repository = await createTicketRepository(harness);
      const workFolder = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      runGit(workFolder, ['reset', '--quiet', '--hard', 'HEAD~1']);

      const output = await beginTicket(harness, repository.folder, '38');

      expect(output).toBe(`#38 Ticket 38 is In Progress.\nBranch: 38-scan\nFolder: ${workFolder}`);
      expect(existsSync(join(workFolder, 'scan.ts'))).toBe(true);
    });

    it('says so when the branch here has other commits', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const repository = await createTicketRepository(harness);
      const workFolder = await pushTicketBranch(repository, '38-scan', { 'scan.ts': 'scan' });
      runGit(workFolder, ['reset', '--quiet', '--hard', 'HEAD~1']);
      await commitFile(workFolder, 'other.ts', 'other');

      const output = await beginTicket(harness, repository.folder, '38');

      expect(output).toContain(
        'This folder does not have the newest commits of the branch on GitHub. ' +
          'Merge origin/38-scan before you build. '
      );
      expect(existsSync(join(workFolder, 'other.ts'))).toBe(true);
    });
  });

  describe('when the ticket has two branches', () => {
    it('names both, and opens none', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const { folder } = await createTicketRepository(harness);
      runGit(folder, ['branch', '38-first']);
      runGit(folder, ['branch', '38-second']);

      const beginning = beginTicket(harness, folder, '38');

      await expect(beginning).rejects.toThrow(
        '#38 has more than one branch, so none was opened: 38-first, 38-second'
      );
      expect(existsSync(join(folder, '.claude/worktrees'))).toBe(false);
    });
  });

  it.each([
    { numberText: '38', problem: '#38 is closed, so nothing was started' },
    { numberText: undefined, problem: 'Give the number of the ticket, such as 38' },
  ])('refuses $numberText with "$problem"', async ({ numberText, problem }) => {
    const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
    const { folder } = await createTicketRepository(harness);
    answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

    const beginning = beginTicket(harness, folder, numberText);

    await expect(beginning).rejects.toThrow(problem);
    expect(listBranches(folder)).toEqual(['main']);
    expect(listChanges(findFakeGitHub(harness))).toEqual([]);
  });
});
