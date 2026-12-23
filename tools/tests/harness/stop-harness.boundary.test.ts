import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { createHarness, listFakeSessions, printTickets } from '../_fixtures/harness/harness';

const STOPPED = 'Every stream has stopped. The next start continues each one where it left off.';

describe('stopping the harness', () => {
  describe('when two streams run', () => {
    it('stops both sessions', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders', 267: 'Show tasks' }));
      await startHarness(harness);

      const result = await stopHarness(harness);

      const sessions = await listFakeSessions(harness);
      expect(result).toBe(STOPPED);
      expect(sessions.map(session => session.state)).toEqual(['stopped', 'stopped']);
    });
  });

  describe('when nothing runs', () => {
    it('succeeds', async () => {
      const harness = await createHarness(printTickets({}));

      expect(await stopHarness(harness)).toBe(STOPPED);
    });
  });
});
