import { describe, expect, it } from 'vitest';

import { toHistoryListItems } from '../../src/history-screen/history-screen';
import { toHistoryEntry } from '../_fixtures/history-screen/history-entry';

describe('History list items', () => {
  it('puts each day before its entries, and stripes every second entry of a day', () => {
    const water = toHistoryEntry('water');
    const rent = toHistoryEntry('rent');
    const stretch = toHistoryEntry('stretch');
    const stamps = toHistoryEntry('stamps');

    const days = [
      { date: '2026-12-18', label: 'Today, Fri, Dec 18', entries: [water, rent, stretch] },
      { date: '2026-12-17', label: 'Yesterday, Thu, Dec 17', entries: [stamps] },
    ];
    const filter = { search: '', range: 'allTime' as const };
    const items = toHistoryListItems(days, { filter, pressedIds: [], pressedIdsInSearch: [] });

    expect(items).toEqual([
      { type: 'day', id: '2026-12-18', label: 'Today, Fri, Dec 18' },
      { type: 'entry', id: 'water', entry: water, isStriped: false },
      { type: 'entry', id: 'rent', entry: rent, isStriped: true },
      { type: 'entry', id: 'stretch', entry: stretch, isStriped: false },
      { type: 'day', id: '2026-12-17', label: 'Yesterday, Thu, Dec 17' },
      { type: 'entry', id: 'stamps', entry: stamps, isStriped: false },
    ]);
  });
});
