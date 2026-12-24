import { describe, expect, it } from 'vitest';

import { reconnectStreams } from '../../harness/reconnect-streams';
import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import {
  changeFakeSession,
  createHarness,
  listClaudeCalls,
  runWithCheckListed,
} from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

describe('reconnecting the streams', () => {
  describe('when one stream is idle and one is busy', () => {
    it('restarts the idle one now, and the busy one once after its work ends', async () => {
      const created = await createHarness(
        makeBuildOrder({ 38: 'Scan folders', 267: 'Show tasks' })
      );
      const harness = await runWithCheckListed(created);
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'done' });

      const result = await reconnectStreams(harness);
      const linesDuringWork = await checkStreams(harness);
      await changeFakeSession(harness, '#267 Show tasks', { state: 'done' });
      const linesAfterWork = await checkStreams(harness);
      const linesLater = await checkStreams(harness);

      expect(result).toBe('Stream 1: reconnected\nStream 2: busy, reconnects when it finishes');
      expect(linesDuringWork).toEqual([]);
      expect(linesAfterWork).toEqual(['Stream 2: restarted, to connect it to the phone']);
      expect(linesLater).toEqual([]);
      expect(await listClaudeCalls(harness, 'respawn')).toHaveLength(2);
    });
  });

  describe('when a busy stream is stopped before its reconnect', () => {
    it('is not restarted again after the next start', async () => {
      const created = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const harness = await runWithCheckListed(created);
      await startHarness(harness);
      await reconnectStreams(harness);
      await stopHarness(harness);

      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'done' });
      const lines = await checkStreams(harness);

      expect(lines).toEqual([]);
    });
  });

  describe('when the harness is not running', () => {
    it('refuses, and says to start it', async () => {
      const harness = await createHarness(makeBuildOrder({}));

      const reconnect = reconnectStreams(harness);

      await expect(reconnect).rejects.toThrow('The harness is not running. Start it first.');
    });
  });
});
