import { Temporal } from 'temporal-polyfill';

import {
  type HistoryEntry,
  type HistoryFilter,
  type HistoryKindFilter,
  historyKindLabels,
  type HistoryRange,
  type HistorySearchTexts,
} from './history-screen.domain';

const rangeDays = { today: 1, last7Days: 7, last30Days: 30 };

export function isShown(
  { kind, texts }: HistorySearchTexts,
  date: string,
  { filter, today }: { filter: HistoryFilter; today: string }
): boolean {
  const search = filter.search.trim().toLowerCase();
  const matchesSearch = [...texts, historyKindLabels[kind]].some(text =>
    text.toLowerCase().includes(search)
  );
  const matchesKind = filter.kind === 'all' || filter.kind === toFilterKind(kind);
  return matchesSearch && matchesKind && isInRange(date, filter.range, today);
}

function isInRange(date: string, range: HistoryRange, today: string): boolean {
  if (range === 'allTime') {
    return true;
  }

  const days = rangeDays[range];
  const firstDay = Temporal.PlainDate.from(today).subtract({ days: days - 1 });
  const day = Temporal.PlainDate.from(date);
  return Temporal.PlainDate.compare(day, firstDay) >= 0;
}

function toFilterKind(kind: HistoryEntry['kind']): HistoryKindFilter {
  if (kind === 'comment' || kind === 'category' || kind === 'tag') {
    return 'task';
  }
  if (kind === 'group') {
    return 'step';
  }
  return kind;
}
