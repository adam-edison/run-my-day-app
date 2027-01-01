import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('announcement settings in History', () => {
  it('opens an edited step and an edited task to their changed announcement settings', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '4d6f8b0c-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
          occurredAt: '2026-12-18T09:00:00.000Z',
          itemType: 'task',
          itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          eventType: 'edited',
          changes: { announcesResuming: { old: false, new: true } },
        },
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T10:00:00.000Z',
          itemType: 'step',
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'edited',
          changes: {
            announcesStart: { old: true, new: false },
            startSounds: {
              old: [],
              new: [{ type: 'sound', name: 'Whistle' }, { type: 'announcement' }],
            },
          },
        },
      ],
      goingStepRuns: [],
      routines: [],
      tasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    expect(listHistoryEntries(days).flatMap(entry => entry.details.fields)).toEqual([
      {
        label: 'Announce this step when it starts',
        type: 'change',
        before: { type: 'text', text: 'On' },
        after: { type: 'text', text: 'Off' },
      },
      {
        label: 'Sounds and vibrations',
        type: 'change',
        before: { type: 'text', text: 'Nothing' },
        after: { type: 'list', items: ['Whistle', 'Announcement'] },
      },
      {
        label: 'Announce this task when it resumes',
        type: 'change',
        before: { type: 'text', text: 'Off' },
        after: { type: 'text', text: 'On' },
      },
    ]);
  });
});
