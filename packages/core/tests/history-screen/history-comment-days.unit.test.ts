import { describe, expect, it } from 'vitest';

import { toHistoryEntryRows } from '../_fixtures/history-screen/history-entry-rows';

describe('History days with comment edits and deletions', () => {
  it('shows a deleted comment by its old text and an edited comment with its old text', () => {
    const events = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-12T11:01:00.000Z',
        itemType: 'comment' as const,
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        eventType: 'edited' as const,
        changes: {
          text: { old: 'Plumber says the valve is worn', new: 'Plumber says the valve is old' },
        },
      },
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T11:02:00.000Z',
        itemType: 'comment' as const,
        itemId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        eventType: 'deleted' as const,
        changes: { text: { old: 'Bought a new valve', new: null } },
      },
    ];

    expect(toHistoryEntryRows(events, 'all')).toEqual([
      ['Bought a new valve', 'comment', 'Deleted'],
      ['Plumber says the valve is old', 'comment', 'Edited · was “Plumber says the valve is worn”'],
    ]);
  });

  it('keeps a comment event under the Tasks filter and hides it under the Steps filter', () => {
    const events = [
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T11:02:00.000Z',
        itemType: 'comment' as const,
        itemId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        eventType: 'deleted' as const,
        changes: { text: { old: 'Bought a new valve', new: null } },
      },
    ];

    expect([toHistoryEntryRows(events, 'task'), toHistoryEntryRows(events, 'step')]).toEqual([
      [['Bought a new valve', 'comment', 'Deleted']],
      [],
    ]);
  });
});
