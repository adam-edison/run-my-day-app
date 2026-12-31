import { describe, expect, it } from 'vitest';

import { RunningDeviceRepository } from '../../src/running-device/running-device.repository';
import { runningDevice } from '../../src/running-device/running-device.schema';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { toSavedRun } from '../_fixtures/running-device/saved-run';

const phoneId = 'd1b2c3d4-0000-4000-8000-000000000001';
const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const at0700 = Date.parse('2026-12-16T07:00:00.000Z');
const at0712 = Date.parse('2026-12-16T07:12:00.000Z');

describe('the running device that an older app version saved, with PostgreSQL', () => {
  it('reads the one group of each step that an older app version saved as a list of groups', async () => {
    const userId = await createTestUser();
    const morning = toSavedRun(morningRunId, 'Morning', '2026-12-16T07:00:00.000Z');
    const round = {
      id: 'round',
      name: 'Round',
      roundNumber: 2,
      roundCount: 8,
      estimateSeconds: 40,
    };
    const steps = morning.steps.map(({ groups: _groups, ...step }) => ({ ...step, group: round }));
    const { runId, source, name, timeZone } = morning;
    const wash = {
      id: `${runId}:wash`,
      hostRunId: runId,
      origin: { runId, source, name, position: 0 },
      timeZone,
      steps,
      currentIndex: 0,
      startedAt: at0700,
      extendedMilliseconds: 0,
      extensions: [],
      endedAt: null,
      ends: [],
      skippedStepIds: [],
    };
    const older = {
      deviceId: phoneId,
      takenAt: at0700,
      savedAt: at0712,
      runs: [{ ...morning, steps }],
      background: [wash],
    };

    const found = await createAppDatabaseClient().runAsUser({
      userId,
      run: async databaseTransaction => {
        await databaseTransaction.insert(runningDevice).values({ ...older, userId });
        return new RunningDeviceRepository({ databaseTransaction }).findRunningDevices(userId);
      },
    });

    const current = morning.steps.map(step => ({ ...step, groups: [round] }));
    expect(found).toEqual([
      {
        ...older,
        runs: [{ ...morning, steps: current }],
        background: [{ ...wash, steps: current }],
        eventMemory: { blocks: [], toldEventIds: [] },
      },
    ]);
  });
});
