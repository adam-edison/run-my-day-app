import type { HistoryDay, HistoryListItem } from './history-screen.domain';

export function toHistoryListItems(days: HistoryDay[]): HistoryListItem[] {
  return days.flatMap(({ date, label, entries }) => [
    { type: 'day', id: date, label },
    ...entries.map((entry, index) => ({
      type: 'entry' as const,
      id: entry.id,
      entry,
      isStriped: index % 2 === 1,
    })),
  ]);
}
