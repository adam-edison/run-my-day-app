import { vi } from 'vitest';

import type { Routine, SavedRoutine } from '../../../src/routine/routine';
import { toRoutineViews } from '../../../src/routine/routine-views.helpers';
import {
  type RoutineRunApis,
  type RunListActor,
  type RunStoreInterface,
  toRoutineRunState,
} from '../../../src/routine-run/routine-run';
import type { Task } from '../../../src/task/task';
import type { TaskView } from '../../../src/task-view/task-view.domain';
import { cleaningTagId, toFilter, toRoutineWithViews } from '../routine/routine-views';
import { toNewYorkContext } from '../task-view/view-tasks';
import { toStepTask } from './background-run';
import { newYorkHistory, openRunActor, toRunLogApi, toRunStore } from './routine-run';

export interface ViewRunData {
  tasks: Task[];
  routines?: SavedRoutine[];
  views?: TaskView[];
}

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
  data: ViewRunData,
  runStore: RunStoreInterface = toRunStore()
) {
  const context = toNewYorkContext(new Date().toISOString());
  const routine = toRoutineWithViews('Morning routine', contents, { tasks: data.tasks, context });
  const { actor, apis } = openViewRunList(routine, data, runStore);
  const source = { type: 'routine' as const, id: routine.id };
  actor.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
  await vi.advanceTimersByTimeAsync(0);
  return { actor, routine, ...apis };
}

export function openViewRunList(routine: Routine, data: ViewRunData, runStore: RunStoreInterface) {
  const markStepDone = vi
    .fn<RoutineRunApis['taskApi']['markStepDone']>()
    .mockImplementation(({ id }) => {
      const task = data.tasks.find(item => item.id === id);
      return Promise.resolve(
        task === undefined
          ? { type: 'rejected', rejection: 'notFound' }
          : { type: 'markedDone', task }
      );
    });
  const listViewTasks = vi.fn<RoutineRunApis['routineApi']['listViewTasks']>(views => {
    const { tasks, routines = [], views: savedViews = [] } = data;
    const { history, labels } = toNewYorkContext('');
    const now = new Date().toISOString();
    const source = { tasks, routines, views: savedViews, history, now, labels };
    return Promise.resolve(toRoutineViews(views, source));
  });
  const runLogApi = toRunLogApi();
  const actor = openRunActor({
    routineApi: {
      getRoutine: vi.fn().mockResolvedValue({ type: 'loaded', routine }),
      listViewTasks,
    },
    taskApi: { getTask: vi.fn(), markStepDone },
    dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue(newYorkHistory) },
    runLogApi,
    runStore,
    ids: { createId: () => crypto.randomUUID() },
  });
  return { actor, apis: { markStepDone, runLogApi, runStore, listViewTasks } };
}

export async function changeTasks(
  actor: RunListActor,
  data: ViewRunData,
  tasks: Task[]
): Promise<void> {
  data.tasks = tasks;
  actor.send({ type: 'tasksChanged' });
  await vi.advanceTimersByTimeAsync(0);
}

export function readPlan(actor: RunListActor): string[] {
  const { steps } = toRoutineRunState(actor.getSnapshot());
  return steps.map(step => step.stepTitle);
}

export function readCurrentStep(actor: RunListActor): string {
  const { phase, steps, currentIndex } = toRoutineRunState(actor.getSnapshot());
  return phase === 'complete' ? 'complete' : (steps[currentIndex]?.stepTitle ?? 'nothing');
}
