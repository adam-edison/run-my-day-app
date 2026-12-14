import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';
import type { Repeat } from '../../src/task/repeat.domain';

export function toFollowingDueDates(repeat: Repeat, dueDate: string, count: number): string[] {
  const dates: string[] = [];
  let current = dueDate;

  while (dates.length < count) {
    const next = toNextOccurrence({
      repeat,
      dueDate: current,
      today: current,
      firstDayOfWeek: 'monday',
    });

    if (next.type === 'ended') {
      return dates;
    }

    current = next.dueDate;
    dates.push(current);
  }

  return dates;
}
