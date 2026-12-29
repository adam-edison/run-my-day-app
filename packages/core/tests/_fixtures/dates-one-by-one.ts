import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';
import type { Repeat } from '../../src/task/repeat.domain';

export function toDatesOneByOne(repeat: Repeat, dueDate: string, lastDate: string): string[] {
  const found = [dueDate];
  let next = toNextOccurrence({ repeat, dueDate, today: dueDate, firstDayOfWeek: 'monday' });

  while (next.type === 'moved' && next.dueDate <= lastDate) {
    found.push(next.dueDate);
    next = toNextOccurrence({ ...next, today: next.dueDate, firstDayOfWeek: 'monday' });
  }

  return found;
}
