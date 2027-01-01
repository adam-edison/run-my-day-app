import type { LoggedRunEnd } from '../../../src/routine-run/routine-run';
import {
  listBackgroundPlays,
  listRecordPlays,
  listRunPlays,
  listSkippedTasks,
  type SkippedTask,
  toLastTaskRuns,
  toNewestTaskRuns,
  toSkippedTaskMap,
} from '../../../src/skipped-task/skipped-task';
import type { Task } from '../../../src/task/task';
import { toTaskListItems } from '../../../src/task-screen/task-screen';
import { toTaskViewTasks } from '../../../src/task-view/task-view-tasks.helpers';
import { skippedTaskView } from '../../../src/task-view-picker/built-in-task-views.domain';
import type { CalendarDay } from '../block-run/calendar-day';
import type { toRunStore } from '../routine-run/routine-run';
import { toNewYorkContext } from '../task-view/view-tasks';

interface PlayedTasks {
  tasks: Task[];
  ends: LoggedRunEnd[];
  runStore: ReturnType<typeof toRunStore>;
}

export function readSkippedOfDay({ lists, ends, runStore }: CalendarDay): Promise<string[]> {
  return readSkippedList({ tasks: lists.tasks, ends, runStore });
}

export async function readSkippedList({ tasks, ends, runStore }: PlayedTasks): Promise<string[]> {
  const { runs, background } = await runStore.readRuns();
  const endedPlays = ends.flatMap(listRecordPlays);
  const ended = toLastTaskRuns(endedPlays);
  const played = toLastTaskRuns([
    ...runs.flatMap(listRunPlays),
    ...background.flatMap(listBackgroundPlays),
  ]);
  const lastRuns = toNewestTaskRuns(ended, played);
  return toSkippedLines(tasks, listSkippedTasks(lastRuns));
}

export function toSkippedLines(tasks: Task[], skippedTasks: SkippedTask[]): string[] {
  const now = new Date().toISOString();
  const context = { ...toNewYorkContext(now), skippedTasks: toSkippedTaskMap(skippedTasks) };
  const shownTasks = toTaskViewTasks(skippedTaskView, tasks, context);
  const items = toTaskListItems({
    tasks: shownTasks,
    skippedTasks,
    dayAndTimeHistory: [],
    deviceTimeZone: 'UTC',
    now,
  });
  return items.map(({ title, skipText }) => `${title}: ${skipText}`);
}
