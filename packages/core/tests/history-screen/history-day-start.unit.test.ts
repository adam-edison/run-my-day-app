import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';
describe('History days and the day start', () => {
  it('puts an event before the day starts at 04:00 on the day before', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T02:00:00.000Z',
          itemType: 'task',
          itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          eventType: 'edited',
          changes: {
            due: { old: null, new: { date: '2026-12-18', time: '17:00', isOptional: false } },
          },
        },
      ],
      routines: [],
      tasks: [
        {
          id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          title: 'Pay rent',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '',
          groups: [],
          steps: [
            {
              id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
              title: 'Pay',
              estimateSeconds: 300,
              loopCount: 1,
              waitForDone: false,
              groupId: null,
              status: 'ready' as const,
              timeSpentSeconds: null,
              finishedRounds: 0,
              finishedLoops: 0,
            },
          ],
          due: { date: '2026-12-18', time: '17:00', isOptional: false },
          repeat: null,
        },
      ],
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
      now: '2026-12-12T15:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days).toEqual([
      {
        date: '2026-12-11',
        label: 'Yesterday · Fri 11 Dec',
        entries: [
          {
            id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
            time: '02:00',
            title: 'Pay rent',
            kind: 'task',
            routineName: null,
            change: 'Edited',
            details: {
              title: 'Pay rent',
              heading: 'Task · Edited · Yesterday · Fri 11 Dec · 02:00',
              fields: [
                {
                  label: 'Due',
                  type: 'change',
                  before: { type: 'text', text: 'No due date' },
                  after: { type: 'text', text: '18 Dec 17:00' },
                },
              ],
            },
          },
        ],
      },
    ]);
  });
});
