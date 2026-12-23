import { describe, expect, it } from 'vitest';

import { listClaudeSessions, wakeSession } from '../../harness/claude-sessions';
import { startHarness } from '../../harness/start-harness';
import { createHarness, printTickets } from '../_fixtures/harness/harness';

describe('waking a session', () => {
  describe('when the session already runs, so claude starts a copy', () => {
    it('stops the copy and keeps the session', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      const [session] = await listClaudeSessions(harness);

      if (session === undefined) {
        throw new Error('The harness started no session');
      }

      await wakeSession(harness, session, { folder: `${harness.cloneFolderPrefix}1` });

      const sessions = await listClaudeSessions(harness);
      const running = sessions.filter(({ pid }) => pid !== undefined);
      expect(sessions).toHaveLength(2);
      expect(running.map(({ id }) => id)).toEqual([session.id]);
    });
  });
});
