import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('wait for done in History', () => {
  it('shows the setting turned on and off in History', () => {
    const packId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const shoesId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const step = { estimateSeconds: 300, loopCount: 1, status: 'ready' as const };
    const days = toHistoryDays({
      events: [
        {
          id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
          occurredAt: '2026-12-12T11:01:00.000Z',
          itemType: 'step' as const,
          itemId: packId,
          eventType: 'edited' as const,
          changes: { waitForDone: { old: false, new: true } },
        },
        {
          id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T11:02:00.000Z',
          itemType: 'step' as const,
          itemId: shoesId,
          eventType: 'edited' as const,
          changes: { waitForDone: { old: true, new: false } },
        },
      ],
      routines: [],
      tasks: [
        {
          id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          title: 'Get ready for the gym',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '',
          due: null,
          repeat: null,
          groups: [],
          steps: [
            {
              ...step,
              id: packId,
              title: 'Pack gym bag',
              waitForDone: true,
              groupId: null,
              timeSpentSeconds: null,
              finishedRounds: 0,
              finishedLoops: 0,
            },
            {
              ...step,
              id: shoesId,
              title: 'Put on shoes',
              waitForDone: false,
              groupId: null,
              timeSpentSeconds: null,
              finishedRounds: 0,
              finishedLoops: 0,
            },
          ],
        },
      ],
      goingStepRuns: [],
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'UTC',
          firstDayOfWeek: 'monday',
        },
      ],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T12:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    const rows = listHistoryEntries(days).map(({ title, change, details }) => [
      title,
      change,
      details.fields,
    ]);
    expect(rows).toEqual([
      [
        'Put on shoes',
        'Edited',
        [
          {
            label: 'Wait for done',
            type: 'change',
            before: { type: 'text', text: 'On' },
            after: { type: 'text', text: 'Off' },
          },
        ],
      ],
      [
        'Pack gym bag',
        'Edited',
        [
          {
            label: 'Wait for done',
            type: 'change',
            before: { type: 'text', text: 'Off' },
            after: { type: 'text', text: 'On' },
          },
        ],
      ],
    ]);
  });
});
