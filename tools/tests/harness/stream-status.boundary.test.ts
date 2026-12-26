import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { listStreams } from '../../harness/stream-status';
import { makeIssue } from '../_fixtures/github/answers';
import { startIdleStreams } from '../_fixtures/harness/github';
import {
  answerGitHub,
  changeFakeSession,
  createHarness,
  disconnectFromPhone,
} from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

describe('the status of the harness', () => {
  describe('when one stream works, one waits, and one is free', () => {
    it('shows the ticket, the computer, the work, and the phone of each stream', async () => {
      const tickets = makeBuildOrder({ 38: 'Scan folders', 267: 'Show tasks' });
      const harness = await createHarness(tickets, { macMini: 1, macBookPro: 2 });
      await startHarness(harness);
      await changeFakeSession(harness, '#267 Show tasks', { state: 'blocked' });
      await disconnectFromPhone(harness, '#267 Show tasks');

      const status = await listStreams(harness);

      expect(status).toBe(
        'Stream 1 on the Mac mini: #38 Scan folders. It is working, and the phone is connected.\n' +
          'Stream 2 on the MacBook Pro: #267 Show tasks. ' +
          'It waits for you, and the phone is not connected.\n' +
          'Stream 3 on the MacBook Pro: free'
      );
    });
  });

  describe('when the ticket of a stream is finished', () => {
    it('says that its session is not done yet', async () => {
      const harness = await startIdleStreams({ 38: 'Scan folders' });
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });
      await checkStreams(harness);

      const status = await listStreams(harness);

      expect(status).toContain(
        'Stream 1 on the MacBook Pro: #38 Scan folders. ' +
          'Its ticket is finished, but its session is not done yet. It is working'
      );
    });
  });

  describe('when the harness has stopped', () => {
    it('says that the session does not run', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      await stopHarness(harness);

      const status = await listStreams(harness);

      expect(status).toContain(
        'Stream 1 on the MacBook Pro: #38 Scan folders. Its session does not run.'
      );
    });
  });

  describe('when a stream has no place after a start with fewer streams', () => {
    it('names its ticket, and says why it does not run', async () => {
      const tickets = makeBuildOrder({ 38: 'Scan folders', 267: 'Show tasks' });
      const harness = await createHarness(tickets);
      await startHarness(harness, '0,2');
      await startHarness(harness, '0,1');

      const status = await listStreams(harness);

      expect(status).toContain(
        'Stream 2 does not run, because the harness has 1 stream now. It keeps #267 Show tasks'
      );
    });
  });
});
