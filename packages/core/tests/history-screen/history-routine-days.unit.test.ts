import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

describe('routine archives and restores in History', () => {
  it('shows "Cleaning routine" archived and then restored under the Routines kind', () => {
    const cleaning = toRoutine('Cleaning routine', []);
    const events = [
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-16T15:00:00.000Z',
        itemType: 'routine' as const,
        itemId: cleaning.id,
        eventType: 'archived' as const,
        changes: { isArchived: { old: false as const, new: true as const } },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-16T15:05:00.000Z',
        itemType: 'routine' as const,
        itemId: cleaning.id,
        eventType: 'restored' as const,
        changes: { isArchived: { old: true as const, new: false as const } },
      },
    ];

    const days = toHistoryDays({
      events,
      tasks: [],
      routines: [cleaning],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-16T16:00:00.000Z',
      filter: { search: '', kind: 'routine', range: 'today' },
    });

    expect(days.flatMap(day => day.entries)).toEqual([
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        time: '15:05',
        title: 'Cleaning routine',
        kind: 'routine',
        routineName: null,
        change: 'Restored',
        details: {
          title: 'Cleaning routine',
          heading: 'Routine · Restored · Today · Wed 16 Dec · 15:05',
          fields: [
            {
              label: 'Archived',
              type: 'change',
              before: { type: 'text', text: 'Yes' },
              after: { type: 'text', text: 'No' },
            },
          ],
        },
      },
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        time: '15:00',
        title: 'Cleaning routine',
        kind: 'routine',
        routineName: null,
        change: 'Archived',
        details: {
          title: 'Cleaning routine',
          heading: 'Routine · Archived · Today · Wed 16 Dec · 15:00',
          fields: [
            {
              label: 'Archived',
              type: 'change',
              before: { type: 'text', text: 'No' },
              after: { type: 'text', text: 'Yes' },
            },
          ],
        },
      },
    ]);
  });
});
