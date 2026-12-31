import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';

describe('Search of History by texts that the rows no longer show', () => {
  it('finds a finished loop by its time', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'step',
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'loopEnded',
          changes: { finishedLoops: { old: 0, new: 1 }, loopTotal: 3, timeSpentSeconds: 180 },
        },
        {
          id: '6f7a8b9c-0d1e-4f2a-9b3c-4d5e6f7a8b9c',
          occurredAt: '2026-12-12T10:10:00.000Z',
          itemType: 'step',
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'loopEnded',
          changes: { finishedLoops: { old: 1, new: 2 }, loopTotal: 3, timeSpentSeconds: 120 },
        },
      ],
      tasks: [],
      routines: [],
      goingStepRuns: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T12:00:00.000Z',
      filter: { search: '3 min', range: 'allTime' },
    });

    expect(days.flatMap(day => day.entries.map(entry => entry.change))).toEqual([
      'Loop 1 of 3 finished',
    ]);
  });
});
