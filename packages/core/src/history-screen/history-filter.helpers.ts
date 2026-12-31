import { Temporal } from 'temporal-polyfill';

import {
  type HistoryFilter,
  historyKindLabels,
  type HistoryRange,
  type HistoryRun,
  type HistoryRunPart,
} from './history-screen.domain';

const rangeDays = { today: 1, last7Days: 7, last30Days: 30 };

export function hasSearch({ search }: Pick<HistoryFilter, 'search'>): boolean {
  return search.trim() !== '';
}

export function hasFoundText(texts: string[], { search }: Pick<HistoryFilter, 'search'>): boolean {
  const searched = search.trim().toLowerCase();
  return texts.some(text => text.toLowerCase().includes(searched));
}

export function isInRange(date: string, range: HistoryRange, today: string): boolean {
  if (range === 'allTime') {
    return true;
  }

  const days = rangeDays[range];
  const firstDay = Temporal.PlainDate.from(today).subtract({ days: days - 1 });
  const day = Temporal.PlainDate.from(date);
  return Temporal.PlainDate.compare(day, firstDay) >= 0;
}

export function toFoundRuns(run: HistoryRun, filter: HistoryFilter): HistoryRun[] {
  if (!hasSearch(filter)) {
    return [run];
  }

  if (run.parts.some(part => isPartFound(part, filter))) {
    return [{ ...run, isOpen: true, parts: toFoundParts(run.parts, filter) }];
  }

  const texts = [run.title, run.change, historyKindLabels[run.kind]];
  return hasFoundText(texts, filter) ? [run] : [];
}

function toFoundParts(parts: HistoryRunPart[], filter: HistoryFilter): HistoryRunPart[] {
  const found = parts.filter(part => isPartFound(part, filter));

  if (found.length === 0) {
    return parts;
  }

  return found.map(part => {
    if (part.type === 'step') {
      return part;
    }

    const holdsFound = part.parts.some(inner => isPartFound(inner, filter));
    const isOpen = holdsFound || part.isOpen;
    return { ...part, isOpen, parts: toFoundParts(part.parts, filter) };
  });
}

function isPartFound(part: HistoryRunPart, filter: HistoryFilter): boolean {
  if (part.type === 'step') {
    return hasFoundText([part.name, part.entry.change], filter);
  }

  return hasFoundText([part.name], filter) || part.parts.some(inner => isPartFound(inner, filter));
}
