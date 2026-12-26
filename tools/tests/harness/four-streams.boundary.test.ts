import { writeFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { markSessionDone } from '../../harness/done-session';
import { checkStreams } from '../../harness/stream-check';
import { listStreams } from '../../harness/stream-status';
import { makeIssue } from '../_fixtures/github/answers';
import { startIdleStreams } from '../_fixtures/harness/github';
import { answerGitHub, changeBuildOrder, listFakeSessions } from '../_fixtures/harness/harness';

const FIVE_TICKETS = {
  38: 'Scan folders',
  267: 'Show tasks',
  399: 'Keep a run',
  402: 'Connect a calendar',
  503: 'Load a page',
};

describe('running four streams at once', () => {
  describe('when five tickets share no label', () => {
    it('starts four sessions, each in its own clone, and leaves the fifth ticket', async () => {
      const harness = await startIdleStreams(FIVE_TICKETS);

      const sessions = await listFakeSessions(harness);

      const places = sessions.map(({ name, cwd }) => `${name} in ${cwd.split('/').at(-1)}`);
      expect(places).toEqual([
        '#267 Show tasks in stream-2',
        '#38 Scan folders in stream-1',
        '#399 Keep a run in stream-3',
        '#402 Connect a calendar in stream-4',
      ]);
    });
  });

  describe('when no pull request has merged', () => {
    it('leaves each ticket with its stream through two checks', async () => {
      const harness = await startIdleStreams(FIVE_TICKETS);

      const firstLines = await checkStreams(harness);
      const secondLines = await checkStreams(harness);

      const status = await listStreams(harness);
      expect([...firstLines, ...secondLines]).toEqual([]);
      expect(status).toContain('Stream 1 on the MacBook Pro: #38 Scan folders');
      expect(status).toContain('Stream 2 on the MacBook Pro: #267 Show tasks');
      expect(status).toContain('Stream 3 on the MacBook Pro: #399 Keep a run');
      expect(status).toContain('Stream 4 on the MacBook Pro: #402 Connect a calendar');
    });
  });

  describe('when the session of one stream is marked done', () => {
    it('gives the fifth ticket to that stream, and the other three keep theirs', async () => {
      const harness = await startIdleStreams(FIVE_TICKETS);
      answerGitHub(harness, { 'issues/267': makeIssue(267, { state: 'closed' }) });
      const excludePath = `${harness.cloneFolderPrefix}2/.git/info/exclude`;
      await writeFile(excludePath, 'node_modules/\n');
      await markSessionDone(harness, '2');
      changeBuildOrder(harness, {
        38: 'Scan folders',
        399: 'Keep a run',
        402: 'Connect a calendar',
        503: 'Load a page',
      });

      const lines = await checkStreams(harness);

      const status = await listStreams(harness);
      expect(lines).toContain('Stream 2: freed, because its session is done');
      expect(lines).toContain('Stream 2 on the MacBook Pro: started #503 Load a page');
      expect(status).toContain('Stream 1 on the MacBook Pro: #38 Scan folders');
      expect(status).toContain('Stream 3 on the MacBook Pro: #399 Keep a run');
      expect(status).toContain('Stream 4 on the MacBook Pro: #402 Connect a calendar');
    });
  });
});
