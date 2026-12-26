import { describe, expect, it } from 'vitest';

import { toHistoryEntryRows } from '../_fixtures/history-screen/history-entry-rows';

describe('History days with finished loops', () => {
  it('shows one row for each finished loop of a step with its number and the loop total', () => {
    const pushUpsId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const events = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-12T10:00:00.000Z',
        itemType: 'step' as const,
        itemId: pushUpsId,
        eventType: 'loopEnded' as const,
        changes: { finishedLoops: { old: 0, new: 1 }, loopTotal: 3, timeSpentSeconds: 180 },
      },
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T10:10:00.000Z',
        itemType: 'step' as const,
        itemId: pushUpsId,
        eventType: 'loopEnded' as const,
        changes: { finishedLoops: { old: 1, new: 2 }, loopTotal: 3, timeSpentSeconds: 120 },
      },
      {
        id: '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e7f',
        occurredAt: '2026-12-12T10:10:00.000Z',
        itemType: 'step' as const,
        itemId: pushUpsId,
        eventType: 'loopEnded' as const,
        changes: {
          finishedLoops: { old: 2, new: 3 },
          loopTotal: 3,
          timeSpentSeconds: 120,
          status: { old: 'ready' as const, new: 'done' as const },
        },
      },
    ];

    expect(toHistoryEntryRows(events, 'step').map(([, , change]) => change)).toEqual([
      'Loop 3 of 3 finished',
      'Loop 2 of 3 finished',
      'Loop 1 of 3 finished',
    ]);
  });
});
