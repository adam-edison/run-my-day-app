import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { markSessionDone } from '../../harness/done-session';
import { freeStreamByNumber } from '../../harness/harness';
import { withProgressStore } from '../../harness/progress-store';
import { removeStreamSession } from '../../harness/session-store';
import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { listStreams } from '../../harness/stream-status';
import { makeIssue } from '../_fixtures/github/answers';
import { startWithMergedTicket } from '../_fixtures/harness/finished-ticket';
import { startIdleStreams } from '../_fixtures/harness/github';
import {
  answerGitHub,
  changeBuildOrder,
  changeFakeSession,
  failGitHub,
  findFakeSession,
  listFakeSessions,
} from '../_fixtures/harness/harness';
import { listBranches } from '../_fixtures/harness/ticket-repository';

const TIMEOUT_MILLISECONDS = 20_000;
const SESSION_NAME = '#38 Scan folders';
const FREED = 'Stream 1: freed, because its session is done';
const NEXT_TICKET = 'Stream 1 on the MacBook Pro: started #399 Keep a run';

describe('ending a session that is marked done', { timeout: TIMEOUT_MILLISECONDS }, () => {
  it('stops the session, cleans up its ticket, and starts the next ticket', async () => {
    const { harness, cloneFolder, worktree } = await startWithMergedTicket();
    const { id } = await findFakeSession(harness, SESSION_NAME);
    await markSessionDone(harness, '1');
    changeBuildOrder(harness, { 399: 'Keep a run' });

    const lines = await checkStreams(harness);

    const sessions = await listFakeSessions(harness);
    expect(lines).toEqual([
      FREED,
      'Stream 1: Removed the folder of 38-scan-folders. Removed 38-scan-folders.',
      'Stream 1: Deleted 38-scan-folders on GitHub.',
      NEXT_TICKET,
    ]);
    expect(sessions.find(session => session.id === id)?.state).toBe('stopped');
    expect(existsSync(worktree)).toBe(false);
    expect(listBranches(cloneFolder)).not.toContain('38-scan-folders');
    expect(listBranches(harness.repositoryFolder)).toEqual(['main']);
  });

  it('waits until a session that still works has finished', async () => {
    const { harness } = await startWithMergedTicket();
    await markSessionDone(harness, '1');
    changeBuildOrder(harness, {});
    await changeFakeSession(harness, SESSION_NAME, { state: 'working' });

    const busyLines = await checkStreams(harness);
    await changeFakeSession(harness, SESSION_NAME, { state: 'done' });
    const idleLines = await checkStreams(harness);

    expect(busyLines).toEqual([]);
    expect(idleLines).toContain(FREED);
  });

  it('keeps a session that made new work after its mark, and tells it again', async () => {
    const { harness, worktree } = await startWithMergedTicket();
    await markSessionDone(harness, '1');
    await writeFile(join(worktree, 'late.ts'), 'late');
    await changeFakeSession(harness, SESSION_NAME, { state: 'done', startedAt: 0 });

    const lines = await checkStreams(harness);

    expect(lines).toEqual([
      'Stream 1: not ended, because it has new work that is not on GitHub',
      expect.stringMatching(/^Stream 1: File .+\/38-scan-folders\/late\.ts$/),
      'Stream 1: woken with the end of its ticket',
    ]);
    expect(existsSync(join(worktree, 'late.ts'))).toBe(true);
    expect(await listStreams(harness)).toContain('its session is not done yet');
  });

  it('frees a marked stream whose session never started', async () => {
    const { harness } = await startWithMergedTicket();
    await markSessionDone(harness, '1');
    withProgressStore(harness.databasePath, database => removeStreamSession(database, 1));
    changeBuildOrder(harness, {});

    const startResult = await startHarness(harness);
    const lines = await checkStreams(harness);

    expect(startResult).toContain('Stream 1 on the MacBook Pro: done with #38 Scan folders');
    expect(lines).toContain(FREED);
    expect(await listStreams(harness)).toContain('Stream 1 on the MacBook Pro: free');
  });

  it('frees a marked stream that has no place in the current start', async () => {
    const harness = await startIdleStreams({ 38: 'Scan folders', 267: 'Show tasks' });
    const excludePath = `${harness.cloneFolderPrefix}2/.git/info/exclude`;
    await writeFile(excludePath, 'node_modules/\n');
    await startHarness(harness, '0,1');
    answerGitHub(harness, { 'issues/267': makeIssue(267, { state: 'closed' }) });
    await markSessionDone(harness, '2');
    const status = await listStreams(harness);

    const lines = await checkStreams(harness);

    expect(status).toContain(
      'It keeps #267 Show tasks. Its session is marked done, and the next check ends it.'
    );
    expect(lines).toContain('Stream 2: freed, because its session is done');
    expect(await listStreams(harness)).not.toContain('#267');
  });

  it('starts the next ticket when the clean-up fails', async () => {
    const { harness, worktree } = await startWithMergedTicket();
    await markSessionDone(harness, '1');
    failGitHub(harness, 'pulls');
    changeBuildOrder(harness, { 399: 'Keep a run' });

    const lines = await checkStreams(harness);

    expect(lines[0]).toBe(FREED);
    expect(lines[1]).toBe('Stream 1: The clean-up did not finish. GitHub failed: Bad Gateway');
    expect(lines).toContain(NEXT_TICKET);
    expect(existsSync(worktree)).toBe(true);
  });

  it('keeps the mark through a stop and a start of the harness', async () => {
    const { harness } = await startWithMergedTicket();
    await markSessionDone(harness, '1');
    changeBuildOrder(harness, {});
    await stopHarness(harness);

    const startResult = await startHarness(harness);
    const { pid } = await findFakeSession(harness, SESSION_NAME);
    const lines = await checkStreams(harness);

    expect(startResult).toContain('Stream 1 on the MacBook Pro: done with #38 Scan folders');
    expect(pid).toBeUndefined();
    expect(lines).toContain(FREED);
  });

  it('forgets the mark when the developer frees the stream', async () => {
    const { harness } = await startWithMergedTicket();
    await markSessionDone(harness, '1');

    const freed = await freeStreamByNumber(harness, '1');
    await checkStreams(harness);

    expect(freed).toBe('Stream 1 is free. It held #38.');
    expect(await listStreams(harness)).toContain('Stream 1 on the MacBook Pro: #38 Scan folders');
    expect(await listStreams(harness)).not.toContain('marked done');
  });
});
