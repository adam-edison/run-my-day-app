import { describe, expect, it } from 'vitest';

import { listClaudeSessions, wakeSession } from '../../harness/claude-sessions';
import { startHarness } from '../../harness/start-harness';
import { changeFakeSession, createHarness } from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

const SESSION_NAME = '#38 Scan folders';

describe('listing the sessions', () => {
  it.each([
    { state: 'working', status: 'busy', isWorking: true },
    { state: 'working', status: undefined, isWorking: true },
    { state: 'working', status: 'idle', isWorking: false },
    { state: 'blocked', status: 'idle', isWorking: false },
    { state: 'done', status: 'busy', isWorking: false },
  ])(
    'reads state $state with status $status as working: $isWorking',
    async ({ state, status, isWorking }) => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      await changeFakeSession(harness, SESSION_NAME, { state, status });

      const [session] = await listClaudeSessions(harness);

      expect(session?.isWorking).toBe(isWorking);
    }
  );
});

describe('waking a session', () => {
  describe('when the session already runs, so claude starts a copy', () => {
    it('stops the copy and keeps the session', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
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
