import type { Task } from '../../../src/task/task';
import { toTestBlock } from '../block/test-block';
import { toRoutine, toTask } from '../routine-editor/ready-routine-editor';
import { CalendarDay, toCalendarRead, toEntries } from './calendar-day';
import { toTimedEvent } from './timed-events';

export async function openEndedWorkout(): Promise<CalendarDay> {
  const tasks = [toTask('Warm up', 3420), toTask('Squats', 300), toTask('Cool down', 300)];
  const routine = toRoutine('Training', tasks);
  const day = new CalendarDay({
    tasks,
    routines: [routine],
    blocks: [toTestBlock('Workout', { entries: toEntries([routine]) })],
    calendarRead: toCalendarRead([toTimedEvent('event', 'Workout', ['09:00', '10:10'])]),
  });
  await day.openAt('09:00');
  await day.playUntil('09:58');
  await day.changeEvents([toTimedEvent('event', 'Workout', ['09:00', '10:00'])]);
  await day.playUntil('10:02');
  return day;
}

export async function extendWorkout(day: CalendarDay): Promise<void> {
  await day.playUntil('10:05');
  await day.changeEvents([toTimedEvent('event', 'Workout', ['09:00', '10:30'])]);
}

export function changeSquats(tasks: Task[], change: Partial<Task>): Task[] {
  return tasks.map(task => (task.title === 'Squats' ? { ...task, ...change } : task));
}
