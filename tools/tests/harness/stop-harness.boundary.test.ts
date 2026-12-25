import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import {
  createHarness,
  failForSession,
  findFakeSession,
  listFakeSessions,
} from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';
import { createFakeProgram } from '../_fixtures/secret-values/secret-value-check';

const STOPPED = 'Every stream has stopped. The next start continues each one where it left off.';

describe('stopping the harness', () => {
  describe('when two streams run', () => {
    it('stops both sessions', async () => {
      const harness = await createHarness(
        makeBuildOrder({ 38: 'Scan folders', 267: 'Show tasks' })
      );
      await startHarness(harness);

      const result = await stopHarness(harness);

      const sessions = await listFakeSessions(harness);
      expect(result).toBe(STOPPED);
      expect(sessions.map(session => session.state)).toEqual(['stopped', 'stopped']);
    });
  });

  describe('when one session does not stop', () => {
    it('still stops the other one, and names the stream that did not', async () => {
      const harness = await createHarness(
        makeBuildOrder({ 38: 'Scan folders', 267: 'Show tasks' })
      );
      await startHarness(harness);
      await failForSession(harness, 'stop', '#38 Scan folders');
      const { id } = await findFakeSession(harness, '#38 Scan folders');

      const stop = stopHarness(harness);

      await expect(stop).rejects.toThrow(
        'Stream 1 did not stop. claude failed: Background service did not respond. ' +
          `Try: claude stop ${id}`
      );
      const otherSession = await findFakeSession(harness, '#267 Show tasks');
      expect(otherSession.state).toBe('stopped');
    });
  });

  describe('when Tailscale does not answer', () => {
    it('still stops the session, and names the problem', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      const tailscalePath = await createFakeProgram('tailscale', 'exec sleep 5');
      const slowHarness = {
        ...harness,
        containers: { ...harness.containers, tailscalePath },
        quickShell: { ...harness.quickShell, timeoutMilliseconds: 300 },
      };

      const stop = stopHarness(slowHarness);

      await expect(stop).rejects.toThrow('The MacBook Pro did not answer within 0.3 seconds');
      expect((await findFakeSession(harness, '#38 Scan folders')).state).toBe('stopped');
    });
  });

  describe('when nothing runs', () => {
    it('succeeds', async () => {
      const harness = await createHarness(makeBuildOrder({}));

      expect(await stopHarness(harness)).toBe(STOPPED);
    });
  });
});
