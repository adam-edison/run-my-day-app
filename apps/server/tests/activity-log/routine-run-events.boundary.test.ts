import { describe, expect, it } from 'vitest';

import { recordRunTwice } from '../_fixtures/activity-log/routine-run-events';
import { createTestUser } from '../_fixtures/database/test-users';

const runStart = {
  runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
  routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
  routineName: 'Morning routine',
  startedAt: '2026-12-10T07:00:00.000Z',
};

const runEnd = {
  runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
  routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
  routineName: 'Morning routine',
  endedAt: '2026-12-10T07:01:00.000Z',
  stepRuns: [
    {
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
      startedAt: '2026-12-10T07:00:00.000Z',
      estimateSeconds: 60,
      realSeconds: 60,
    },
  ],
};

describe('routine run events in the activity log with PostgreSQL', () => {
  it('stores the run once for each of two users who send the same run ID, with its end sent twice', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();

    const eventTypes = await recordRunTwice(userId, runStart, runEnd);
    const otherEventTypes = await recordRunTwice(otherUserId, runStart, runEnd);

    expect(eventTypes).toEqual(['runStarted', 'run', 'runEnded']);
    expect(otherEventTypes).toEqual(['runStarted', 'run', 'runEnded']);
  });
});
