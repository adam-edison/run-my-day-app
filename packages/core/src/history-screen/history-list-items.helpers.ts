import type {
  HistoryDay,
  HistoryEntry,
  HistoryListItem,
  HistoryPressedRows,
  HistoryRowItem,
  HistoryRunPart,
} from './history-screen.domain';
import { hasSearch } from './history-filter.helpers';

export function toHistoryListItems(
  days: HistoryDay[],
  { filter, pressedIds, pressedIdsInSearch }: HistoryPressedRows
): HistoryListItem[] {
  const pressed = new Set(hasSearch(filter) ? pressedIdsInSearch : pressedIds);
  return days.flatMap(({ date, label, entries }) => [
    { type: 'day', id: date, label },
    ...entries
      .flatMap(entry => toRowItems(entry, pressed))
      .map((item, index) => ({ ...item, isStriped: index % 2 === 1 })),
  ]);
}

export function listHistoryEntries(days: HistoryDay[]): HistoryEntry[] {
  const rows = days.flatMap(day => day.entries);
  return rows.flatMap(row => ('parts' in row ? listStepEntries(row.parts) : [row]));
}

function toRowItems(row: HistoryDay['entries'][number], pressed: Set<string>): HistoryRowItem[] {
  const { id } = row;

  if (!('parts' in row)) {
    return [{ type: 'entry', id, entry: row, isStriped: false }];
  }

  const isOpen = isRowOpen(row, pressed);
  const parts = isOpen ? toPartItems(row.parts, 1, pressed) : [];
  return [{ type: 'run', id, run: row, isOpen, isStriped: false }, ...parts];
}

function toPartItems(
  parts: HistoryRunPart[],
  depth: number,
  pressed: Set<string>
): HistoryRowItem[] {
  return parts.flatMap(part => {
    const isOpen = part.type === 'section' && isRowOpen(part, pressed);
    const inner = part.type === 'section' && isOpen ? part.parts : [];
    const { id } = part;
    return [
      { type: 'part', id, part, depth, isOpen, isStriped: false },
      ...toPartItems(inner, depth + 1, pressed),
    ];
  });
}

function isRowOpen({ id, isOpen }: { id: string; isOpen: boolean }, pressed: Set<string>): boolean {
  return pressed.has(id) !== isOpen;
}

function listStepEntries(parts: HistoryRunPart[]): HistoryEntry[] {
  return parts.flatMap(part => (part.type === 'step' ? [part.entry] : listStepEntries(part.parts)));
}
