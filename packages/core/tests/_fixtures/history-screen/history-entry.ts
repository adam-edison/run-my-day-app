import type { HistoryEntry } from '../../../src/history-screen/history-screen';

export function toHistoryEntry(id: string): HistoryEntry {
  return {
    id,
    time: '09:00',
    title: id,
    kind: 'task',
    change: 'Added',
    details: { title: id, heading: 'Task, Today, Fri, Dec 18, 09:00', fields: [] },
  };
}
