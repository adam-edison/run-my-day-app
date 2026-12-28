import { describe, expect, it } from 'vitest';

import {
  findStepRunChanges,
  recordRunWithEndSentTwice,
} from '../_fixtures/activity-log/routine-run-events';
import { createTestUser } from '../_fixtures/database/test-users';

describe('routine run events in the activity log with PostgreSQL', () => {
  it('stores the run once for each of two users who send the same run ID, with its end sent twice', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const runStart = {
      runId: '6b7c8d9e-0f1a-4b2c-8d3e-4f5a6b7c8d9e',
      routineId: '7c8d9e0f-1a2b-4c3d-9e4f-5a6b7c8d9e0f',
      routineName: 'Workout routine',
      startedAt: '2026-12-10T18:00:00.000Z',
    };
    const runEnd = {
      runId: '6b7c8d9e-0f1a-4b2c-8d3e-4f5a6b7c8d9e',
      routineId: '7c8d9e0f-1a2b-4c3d-9e4f-5a6b7c8d9e0f',
      routineName: 'Workout routine',
      endedAt: '2026-12-10T18:05:00.000Z',
      outcome: 'complete' as const,
      stepRuns: [
        {
          taskId: '8d9e0f1a-2b3c-4d4e-8f5a-6b7c8d9e0f1a',
          stepId: '9e0f1a2b-3c4d-4e5f-9a6b-7c8d9e0f1a2b',
          startedAt: '2026-12-10T18:00:00.000Z',
          estimateSeconds: 300,
          realSeconds: 300,
          outcome: 'done' as const,
        },
      ],
      pauseChanges: [
        {
          type: 'paused' as const,
          taskId: '8d9e0f1a-2b3c-4d4e-8f5a-6b7c8d9e0f1a',
          stepId: '9e0f1a2b-3c4d-4e5f-9a6b-7c8d9e0f1a2b',
          occurredAt: '2026-12-10T18:01:00.000Z',
          lengthSeconds: 60,
        },
        {
          type: 'resumed' as const,
          taskId: '8d9e0f1a-2b3c-4d4e-8f5a-6b7c8d9e0f1a',
          stepId: '9e0f1a2b-3c4d-4e5f-9a6b-7c8d9e0f1a2b',
          occurredAt: '2026-12-10T18:02:00.000Z',
        },
      ],
      extensions: [
        {
          taskId: '8d9e0f1a-2b3c-4d4e-8f5a-6b7c8d9e0f1a',
          stepId: '9e0f1a2b-3c4d-4e5f-9a6b-7c8d9e0f1a2b',
          occurredAt: '2026-12-10T18:03:00.000Z',
          addedSeconds: 60,
        },
      ],
    };

    const eventTypes = await recordRunWithEndSentTwice(userId, runStart, runEnd);
    const otherEventTypes = await recordRunWithEndSentTwice(otherUserId, runStart, runEnd);

    expect(eventTypes).toEqual(['runStarted', 'run', 'paused', 'resumed', 'extended', 'runEnded']);
    expect(otherEventTypes).toEqual([
      'runStarted',
      'run',
      'paused',
      'resumed',
      'extended',
      'runEnded',
    ]);
  });

  it('stores the run of Cleaning routine once inside the run of Morning routine, and names it on its step run', async () => {
    const userId = await createTestUser();
    const cleaningRunId = '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f';
    const cleaningStart = {
      runId: cleaningRunId,
      routineId: '3d4e5f6a-7b8c-4d9e-8f0a-2b3c4d5e6f7a',
      routineName: 'Cleaning routine',
      startedAt: '2026-12-10T08:05:00.000Z',
    };
    const cleaningEnd = {
      runId: cleaningRunId,
      routineId: '3d4e5f6a-7b8c-4d9e-8f0a-2b3c4d5e6f7a',
      routineName: 'Cleaning routine',
      endedAt: '2026-12-10T08:15:00.000Z',
      outcome: 'complete' as const,
      stepRuns: [],
      pauseChanges: [],
      extensions: [],
    };
    const morningStart = {
      runId: '4e5f6a7b-8c9d-4e0f-9a1b-3c4d5e6f7a8b',
      routineId: '5f6a7b8c-9d0e-4f1a-8b2c-4d5e6f7a8b9c',
      routineName: 'Morning routine',
      startedAt: '2026-12-10T08:00:00.000Z',
    };
    const morningEnd = {
      ...cleaningEnd,
      runId: morningStart.runId,
      routineId: morningStart.routineId,
      routineName: 'Morning routine',
      stepRuns: [
        {
          taskId: '6a7b8c9d-0e1f-4a2b-9c3d-5e6f7a8b9c0d',
          stepId: '7b8c9d0e-1f2a-4b3c-8d4e-6f7a8b9c0d1e',
          startedAt: '2026-12-10T08:05:00.000Z',
          estimateSeconds: 600,
          realSeconds: 600,
          outcome: 'done' as const,
          innerRunIds: [cleaningRunId],
        },
      ],
    };

    const cleaningTypes = await recordRunWithEndSentTwice(userId, cleaningStart, cleaningEnd);
    await recordRunWithEndSentTwice(userId, morningStart, morningEnd);
    const stepRuns = await findStepRunChanges(userId);

    expect(cleaningTypes).toEqual(['runStarted', 'runEnded']);
    expect(stepRuns).toMatchObject([
      { routineName: 'Morning routine', innerRunIds: [cleaningRunId] },
    ]);
  });
});
