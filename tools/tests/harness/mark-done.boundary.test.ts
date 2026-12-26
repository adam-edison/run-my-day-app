import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { markSessionDone } from '../../harness/done-session';
import { withProgressStore } from '../../harness/progress-store';
import { listStreamSessions } from '../../harness/session-store';
import { checkStreams } from '../../harness/stream-check';
import { listStreams } from '../../harness/stream-status';
import { makeIssue } from '../_fixtures/github/answers';
import { startWithMergedTicket } from '../_fixtures/harness/finished-ticket';
import { startIdleStreams } from '../_fixtures/harness/github';
import { answerGitHub, createHarness } from '../_fixtures/harness/harness';
import { commitFile, listBranches } from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

const TIMEOUT_MILLISECONDS = 15_000;
const DONE_STATUS = 'Its session is marked done, and the next check ends it.';

describe('marking a session done', { timeout: TIMEOUT_MILLISECONDS }, () => {
  describe('when the ticket is closed and all its work is on GitHub', () => {
    it('marks the stream of the given number', async () => {
      const { harness } = await startWithMergedTicket();

      const output = await markSessionDone(harness, '1');

      expect(output).toBe(
        'Stream 1 is marked done with #38. ' +
          'The next check of the harness ends its session and cleans up.'
      );
      expect(await listStreams(harness)).toContain(DONE_STATUS);
    });

    it("marks the stream's own session when no number is given", async () => {
      const { harness } = await startWithMergedTicket({ 38: 'Scan folders', 267: 'Show tasks' });
      const sessions = withProgressStore(harness.databasePath, listStreamSessions);
      const own = sessions.find(session => session.stream === 1);
      vi.stubEnv('RUN_MY_DAY_STREAM_TAG', own?.tag);
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });

      const output = await markSessionDone(harness);

      expect(output).toContain('Stream 1 is marked done with #38.');
    });
  });

  describe('when the ticket is still open', () => {
    it('refuses, and changes nothing', async () => {
      const harness = await startIdleStreams({ 38: 'Scan folders' });

      const marking = markSessionDone(harness, '1');

      await expect(marking).rejects.toThrow(
        'Stream 1 was not marked done, because #38 is still open.'
      );
      expect(await listStreams(harness)).not.toContain('done');
    });
  });

  describe('when the branch has a commit that is not on GitHub', () => {
    it('refuses, and names the commit', async () => {
      const { harness, worktree } = await startWithMergedTicket();
      await commitFile(worktree, 'late.ts', 'late');

      const marking = markSessionDone(harness, '1');

      await expect(marking).rejects.toThrow(
        /^Stream 1 was not marked done, because this work is not on GitHub:\nCommit [0-9a-f]+: .+$/
      );
      expect(await listStreams(harness)).not.toContain(DONE_STATUS);
    });
  });

  describe('when folders have files that are not committed', () => {
    it('refuses, and names the new file, the edited file, and the file in the clone', async () => {
      const { harness, cloneFolder, worktree } = await startWithMergedTicket();
      await writeFile(join(worktree, 'draft.ts'), 'draft');
      await writeFile(join(worktree, 'scan.ts'), 'edited');
      await writeFile(join(cloneFolder, 'notes.md'), 'notes');

      const marking = markSessionDone(harness, '1');

      await expect(marking).rejects.toThrow(/\/38-scan-folders\/draft\.ts/);
      await expect(marking).rejects.toThrow(/\/38-scan-folders\/scan\.ts/);
      await expect(marking).rejects.toThrow(/\/stream-1\/notes\.md/);
    });
  });

  describe('when the folder of the ticket is not on a branch', () => {
    it('refuses, and names the commit and the new file there', async () => {
      const { harness, worktree } = await startWithMergedTicket();
      runGit(worktree, ['switch', '--quiet', '--detach']);
      await commitFile(worktree, 'late.ts', 'late');
      await writeFile(join(worktree, 'draft.ts'), 'draft');

      const marking = markSessionDone(harness, '1');

      await expect(marking).rejects.toThrow(/\nCommit [0-9a-f]+: .+\nFile .+\/draft\.ts$/);
    });
  });

  describe('when the folder of the ticket was deleted by hand', () => {
    it('marks the session done, and the check removes the branch', async () => {
      const { harness, cloneFolder, worktree } = await startWithMergedTicket();
      await rm(worktree, { recursive: true });

      const output = await markSessionDone(harness, '1');
      await checkStreams(harness);

      expect(output).toContain('Stream 1 is marked done with #38.');
      expect(listBranches(cloneFolder)).not.toContain('38-scan-folders');
    });
  });

  describe('when the only changes are missing files', () => {
    it('marks the session done', async () => {
      const { harness, worktree } = await startWithMergedTicket();
      await rm(join(worktree, 'scan.ts'));

      const output = await markSessionDone(harness, '1');

      expect(output).toContain('Stream 1 is marked done with #38.');
    });
  });

  describe('when the stream cannot be found', () => {
    it('names the streams that hold a ticket', async () => {
      const harness = await startIdleStreams({ 38: 'Scan folders', 267: 'Show tasks' });
      const message = 'Name a stream that holds a ticket: 1 or 2.';

      await expect(markSessionDone(harness)).rejects.toThrow(message);
      await expect(markSessionDone(harness, '4')).rejects.toThrow(message);
    });

    it('says so when no stream holds a ticket', async () => {
      const harness = await createHarness([]);

      await expect(markSessionDone(harness, '1')).rejects.toThrow(
        'No stream holds a ticket, so there is nothing to mark done.'
      );
    });
  });

  describe('when the ticket closes after a refusal', () => {
    it('marks the session done', async () => {
      const { harness } = await startWithMergedTicket();
      answerGitHub(harness, { 'issues/38': makeIssue(38) });
      await expect(markSessionDone(harness, '1')).rejects.toThrow('#38 is still open');
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const output = await markSessionDone(harness, '1');

      expect(output).toContain('Stream 1 is marked done with #38.');
    });
  });
});
