import { describe, expect, it } from 'vitest';

import { isConnectedToPhone, listClaudeSessions } from '../../harness/claude-sessions';
import { readHarness } from '../../harness/harness-settings';
import { startIdleClaudeSession } from '../_fixtures/harness/real-claude';

const TEST_TIMEOUT_MILLISECONDS = 60_000;

describe.skipIf(process.env.CI)('the installed Claude Code', () => {
  describe('when a background session starts with Remote Control on', () => {
    it(
      'lists the session, and shows in its record that the phone is connected',
      async () => {
        const harness = readHarness();
        const id = await startIdleClaudeSession(harness);

        await expect
          .poll(
            async () => {
              const sessions = await listClaudeSessions(harness);
              const pid = sessions.find(session => session.id === id)?.pid;
              return pid !== undefined && (await isConnectedToPhone(harness, pid));
            },
            { timeout: 40_000, interval: 2000 }
          )
          .toBe(true);
      },
      TEST_TIMEOUT_MILLISECONDS
    );
  });
});
