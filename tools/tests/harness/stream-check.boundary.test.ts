import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { checkStreams } from '../../harness/stream-check';
import {
  changeFakeSession,
  createHarness,
  disconnectFromPhone,
  failRespawn,
  findFakeSession,
  listClaudeCalls,
  printTickets,
} from '../_fixtures/harness/harness';

describe('checking the streams', () => {
  describe('when a session runs and is connected', () => {
    it('leaves it alone', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'done', startedAt: 0 });

      expect(await checkStreams(harness)).toEqual([]);
    });
  });

  describe('when the process of a session is gone', () => {
    it('wakes the same session', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      const { sessionId } = await findFakeSession(harness, '#38 Scan folders');
      await changeFakeSession(harness, '#38 Scan folders', { pid: undefined, startedAt: 0 });

      const lines = await checkStreams(harness);

      const [, resume = []] = await listClaudeCalls(harness, '--bg');
      expect(lines).toEqual(['Stream 1: woken, because its session was not running']);
      expect(resume.slice(0, 3)).toEqual(['--bg', '--resume', sessionId]);
    });
  });

  describe('when an idle session lost the phone', () => {
    it('restarts it', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'done', startedAt: 0 });
      await disconnectFromPhone(harness, '#38 Scan folders');

      const lines = await checkStreams(harness);

      const { id } = await findFakeSession(harness, '#38 Scan folders');
      expect(lines).toEqual(['Stream 1: restarted, to connect it to the phone']);
      expect(await listClaudeCalls(harness, 'respawn')).toEqual([['respawn', id]]);
    });
  });

  describe('when a session that waits for an answer lost the phone', () => {
    it('restarts it', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'blocked', startedAt: 0 });
      await disconnectFromPhone(harness, '#38 Scan folders');

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1: restarted, to connect it to the phone']);
    });
  });

  describe('when a session in the middle of work lost the phone', () => {
    it('waits until the work ends, then restarts it', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'working', startedAt: 0 });
      await disconnectFromPhone(harness, '#38 Scan folders');

      const linesDuringWork = await checkStreams(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'done' });
      const linesAfterWork = await checkStreams(harness);

      expect(linesDuringWork).toEqual([]);
      expect(linesAfterWork).toEqual(['Stream 1: restarted, to connect it to the phone']);
    });
  });

  describe('when the restart of one stream fails', () => {
    it('gives the reason, and still restarts the other stream', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders', 267: 'Show tasks' }));
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'done', startedAt: 0 });
      await changeFakeSession(harness, '#267 Show tasks', { state: 'done', startedAt: 0 });
      await disconnectFromPhone(harness, '#38 Scan folders');
      await disconnectFromPhone(harness, '#267 Show tasks');
      await failRespawn(harness, '#38 Scan folders');

      const lines = await checkStreams(harness);

      expect(lines).toEqual([
        'Stream 1: claude failed: Background service did not respond',
        'Stream 2: restarted, to connect it to the phone',
      ]);
    });
  });
});
