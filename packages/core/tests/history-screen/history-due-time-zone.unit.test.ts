import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('time zones in History', () => {
  it('names the time zone of a due time before and after a change', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T10:00:00.000Z',
          itemType: 'task',
          itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          eventType: 'edited',
          changes: {
            due: {
              old: { date: '2026-12-22', time: '09:00', isOptional: false },
              new: {
                date: '2026-12-22',
                time: '09:00',
                timeZone: 'America/New_York',
                isOptional: false,
              },
            },
          },
        },
      ],
      goingStepRuns: [],
      routines: [],
      tasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'Europe/London',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    const details = JSON.stringify(listHistoryEntries(days)[0]?.details);
    expect(details).toContain('Dec 22 09:00, New York');
    expect(details).toContain('"Dec 22 09:00"');
  });
});
