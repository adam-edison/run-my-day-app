import type { BlockScreenLists } from '../../../src/block-screen/block-screen';
import type { Routine } from '../../../src/routine/routine';
import type { Task } from '../../../src/task/task';
import type { TaskView } from '../../../src/task-view/task-view.domain';
import { CalendarDay } from '../block-run/calendar-day';
import { cleaningTagId, toFilter, toRoutineWithViews, toView } from '../routine/routine-views';
import { toNewYorkContext } from '../task-view/view-tasks';
import { toStepTask } from './background-run';

export function toWeeklyTask(
  title: string,
  day: 'monday' | 'tuesday' | 'wednesday',
  date: string
): Task {
  return {
    ...toStepTask(title, [[title, 10]]),
    tagIds: [cleaningTagId],
    due: { date, time: null, isOptional: false },
    repeat: {
      type: 'dueDates',
      ifMissed: 'stayOverdue',
      rule: { frequency: 'weekly', interval: 1, days: [day] },
      ends: { type: 'never' },
    },
  };
}

export function toErrand(title: string, minutes = 5): Task {
  return { ...toStepTask(title, [[title, minutes]]), tagIds: [cleaningTagId] };
}

export function toErrandDueOn(title: string, date: string): Task {
  return { ...toErrand(title), due: { date, time: null, isOptional: false } };
}

export const taggedCleaning = toFilter({
  property: 'tags',
  operator: 'isAnyOf',
  value: [cleaningTagId],
});

export async function startViewRun(
  contents: (Task | TaskView | Routine)[],
  lists: Partial<BlockScreenLists>
): Promise<CalendarDay> {
  const { tasks = [], routines = [] } = lists;
  const context = toNewYorkContext(new Date().toISOString());
  const routine = toRoutineWithViews('Morning routine', contents, { tasks, context });
  const day = new CalendarDay({ ...lists, routines: [routine, ...routines] });
  await day.open();
  await day.startRoutine(routine.id);
  return day;
}

export function toLimitedView(name: string, limit: TaskView['limit']): TaskView {
  return toView(name, { filter: taggedCleaning, limit });
}

export function readPlan({ state }: CalendarDay): string[] {
  return state.steps.map(step => step.stepTitle);
}

export function readCurrentStep({ state }: CalendarDay): string {
  const { phase, steps, currentIndex } = state;
  return phase === 'complete' ? 'complete' : (steps[currentIndex]?.stepTitle ?? 'nothing');
}
