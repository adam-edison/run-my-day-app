import type { EventMemory } from '@run-my-day/core/routine-run';
import { describe, expect, it } from 'vitest';

import {
  acceptWaitingEntries,
  countWaitingRunSaves,
  openDeviceRun,
} from '../../_fixtures/device-data/device-run';
import { toKeptMemory } from '../../_fixtures/device-data/kept-block';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';

const laptopId = 'd1b2c3d4-0000-4000-8000-000000000002';
const runId = '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a';

describe('the started events on SQLite', () => {
  it('are read back with the runs, and are sent once after a run started here', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const memory = toKeptMemory('morning-event');
    await runs.saveRun(toSavedRun(runId, 'Laundry'));
    acceptWaitingEntries(outbox);

    await runs.saveEventMemory(memory);
    const savesAfterChange = countWaitingRunSaves(outbox);
    acceptWaitingEntries(outbox);
    await runs.saveEventMemory(memory);

    expect((await runs.readRuns()).eventMemory).toEqual(memory);
    expect(runStore.readRunningDevice().eventMemory).toEqual(memory);
    expect([savesAfterChange, countWaitingRunSaves(outbox)]).toEqual([1, 0]);
  });

  it('are not sent from a device that never ran a run', async () => {
    const { runs, outbox } = await openDeviceRun();
    const memory = toKeptMemory('morning-event');

    await runs.saveEventMemory(memory);

    expect((await runs.readRuns()).eventMemory).toEqual(memory);
    expect(countWaitingRunSaves(outbox)).toBe(0);
  });

  it('move here from the laptop with its runs', async () => {
    const { runs, runStore } = await openDeviceRun();
    const memory = toKeptMemory('morning-event');
    const takenAt = Date.parse('2026-12-16T09:00:00.000Z');
    const laptop = {
      deviceId: laptopId,
      takenAt,
      savedAt: takenAt,
      runs: [],
      background: [],
      earlyStepEnds: [],
      eventMemory: memory,
    };

    runStore.followServer(laptop);
    await runs.saveEventMemory(toKeptMemory('another-event'));
    const whileElsewhere = await runs.readRuns();
    await runs.takeRuns(Date.parse('2026-12-16T09:20:00.000Z'));

    expect(whileElsewhere).toMatchObject({
      eventMemory: { blocks: [] },
      elsewhere: { eventMemory: memory },
    });
    expect(await runs.readRuns()).toMatchObject({ eventMemory: memory, elsewhere: null });
  });

  it('are empty at first, and are read back as they were last saved', async () => {
    const { runs } = await openDeviceRun();
    const morning: EventMemory['blocks'][number] = {
      eventId: 'google-morning',
      blockId: '6e1f2a3b-4c5d-4e6f-8a7b-9c0d1e2f3a4b',
      blockName: 'Morning',
      endsAt: Date.parse('2026-12-16T08:00:00.000Z'),
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      state: 'cutOff',
      hasRun: true,
      play: {
        plan: { entries: [], isRepeating: false },
        progress: {
          position: 1,
          hasPassPlayed: true,
          playCount: 1,
          passCount: 0,
          entryRun: null,
          completedTaskIds: ['shower'],
          outTaskIds: ['vitamins'],
          skippedLoops: [],
          stoppedTasks: [],
        },
      },
    };
    const { eventMemory: atFirst } = await runs.readRuns();

    await runs.saveEventMemory({ blocks: [], toldEventIds: ['google-strech'] });
    await runs.saveEventMemory({ blocks: [morning], toldEventIds: ['google-strech'] });

    expect(atFirst).toEqual({ blocks: [], toldEventIds: [] });
    const { eventMemory: kept } = await runs.readRuns();
    expect(kept).toEqual({ blocks: [morning], toldEventIds: ['google-strech'] });
  });
});
