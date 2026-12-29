import type { Task } from '../../../src/task/task';
import { toTestBlock } from '../block/test-block';
import { toTask } from '../routine-editor/ready-routine-editor';
import { CalendarDay, toCalendarRead, toEntries, toViewOf } from './calendar-day';
import { toTimedEvent } from './timed-events';

export function createKitchenDay(): CalendarDay {
  const kitchen = toViewOf('Kitchen', ['Counters', 'Floor']);
  return new CalendarDay({
    tasks: [toTask('Counters', 300), toTask('Floor', 300)],
    taskViews: [kitchen],
    blocks: [toTestBlock('Kitchen', { entries: toEntries([kitchen]) })],
    calendarRead: toCalendarRead([
      toTimedEvent('first', 'Kitchen', ['09:00', '09:01']),
      toTimedEvent('second', 'Kitchen', ['10:00', '10:30']),
    ]),
  });
}

export function shortenCounters(tasks: Task[], waitForDone: boolean): Task[] {
  return tasks.map(task =>
    task.title === 'Counters'
      ? { ...task, steps: task.steps.map(step => ({ ...step, estimateSeconds: 30, waitForDone })) }
      : task
  );
}
