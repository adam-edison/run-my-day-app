import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Routine, RoutineAnnouncements } from '../routine/routine.domain';
import { hasProgress } from '../task/step-loops.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import { isPlayedOn } from '../task/task-day.helpers';
import type { Task } from '../task/task.domain';
import type { EntryPlace, PlanMoment, PlayedTask, RunPlan } from './run-plan.domain';
import { isSameRound, toLooplessStepSaves, toOpenRunSteps } from './run-plan-steps.helpers';
import type { RunContent } from './run-source.domain';
import { toFittingRunSteps, toStepsWithinLimit } from './run-view-limit.helpers';
import type { PlannedTask, RunPlace, RunRoutine, RunStep, StepSave } from './saved-run.domain';

export function toRunName(content: RunContent): string {
  if (content.type === 'routine') {
    return content.routine.name;
  }

  return content.type === 'task' ? content.task.title : content.step.title;
}

export function toRunAnnouncements(content: RunContent): RoutineAnnouncements {
  if (content.type !== 'routine') {
    return { announcesStart: false, announcesEnd: false };
  }

  const { announcesStart, announcesEnd } = content.routine;
  return { announcesStart, announcesEnd };
}

export function toRunPlan(content: RunContent, history: DayAndTimeHistory, now: string): RunPlan {
  if (content.type === 'step') {
    return toOneStepPlan(content.task, content.step.id);
  }

  if (content.type === 'task') {
    const started = toStartedTasks(content.task);
    return toPlanOfTasks(started);
  }

  const entries = toEntryPlaces(content.routine, []);
  const playedTasks = toPlayedTasks(entries, history, now);

  if (!entries.some(entry => 'view' in entry)) {
    return toPlanOfTasks(playedTasks);
  }

  const places = toRunPlaces(entries, playedTasks, { history, now });
  return { steps: [], saves: toSavesWithoutSteps(places), places };
}

export function toPlannedTask(
  task: Task,
  { place, routines }: Pick<RunPlace, 'place' | 'routines'>,
  { history, now }: PlanMoment
): PlannedTask[] {
  const played = { task, routines, entryKey: `${place}:${task.id}` };
  return isTaskPlaying(task, history, now) ? [toPlannedPlay(played)] : [];
}

export function toPlanWithoutTasks({ steps, saves, places }: RunPlan, taskIds: string[]): RunPlan {
  return {
    places,
    steps: steps.filter(({ taskId }) => !taskIds.includes(taskId)),
    saves: saves.filter(({ request }) => !taskIds.includes(request.id)),
  };
}

function toTaskRunSteps(played: PlayedTask): RunStep[] {
  const [first, ...later] = toOpenRunSteps(played);
  const isResumed = played.task.steps.some(hasProgress);
  return first === undefined ? [] : [{ ...first, isResumed }, ...later];
}

function toOneStepPlan(task: Task, stepId: string): RunPlan {
  const started = toStartedTasks(task);
  const steps = started.flatMap(toOpenRunSteps).filter(step => step.stepId === stepId);
  const saves = started.flatMap(toLooplessStepSaves);
  return {
    places: [],
    steps: steps.filter(step => isSameRound(step, steps[0])),
    saves: saves.filter(({ request }) => request.stepId === stepId).map(toSaveOfOneStep),
  };
}

function toSaveOfOneStep({
  request,
  stepTitle,
}: ReturnType<typeof toLooplessStepSaves>[number]): StepSave {
  return { request: { ...request, run: { ...request.run, isLastOfTask: false } }, stepTitle };
}

function toStartedTasks(task: Task): PlayedTask[] {
  return isLockedStatus(task.status) ? [] : [{ task, entryKey: `0:${task.id}`, routines: [] }];
}

function toPlayedTasks(
  entries: EntryPlace[],
  history: DayAndTimeHistory,
  now: string
): PlayedTask[] {
  const tasksAfterRun = new Map<string, Task>();
  return entries.flatMap((entry, index) => {
    if ('view' in entry) {
      return [];
    }

    const task = tasksAfterRun.get(entry.task.id) ?? entry.task;

    if (!isTaskPlaying(task, history, now)) {
      return [];
    }

    const completed = toCompletedTask(task, history, now);
    tasksAfterRun.set(task.id, completed);
    return [{ ...entry, task, entryKey: `${index}:${task.id}` }];
  });
}

function toRunPlaces(
  entries: EntryPlace[],
  playedTasks: PlayedTask[],
  moment: PlanMoment
): RunPlace[] {
  return entries.map((entry, place) => {
    const { routines } = entry;

    if ('view' in entry) {
      const { id, filter, sorts, manualOrder, limit, tasks } = entry.view;
      const planned = tasks.flatMap(task => toPlannedTask(task, { place, routines }, moment));
      return {
        place,
        routines,
        view: { id, filter, sorts, manualOrder, limit },
        tasks: planned,
      };
    }

    const played = playedTasks.filter(({ entryKey }) => entryKey === `${place}:${entry.task.id}`);
    return { place, routines, view: null, tasks: played.map(toPlannedPlay) };
  });
}

function toSavesWithoutSteps(places: RunPlace[]): StepSave[] {
  const stepless = places.flatMap(listSteplessTasks);
  const taskIds = stepless.map(({ taskId }) => taskId);
  return stepless
    .filter(({ taskId }, index) => taskIds.indexOf(taskId) === index)
    .flatMap(({ saves }) => saves);
}

function listSteplessTasks({ view, tasks }: RunPlace): PlannedTask[] {
  const limit = view?.limit ?? null;
  return tasks.filter(({ steps }, index) => {
    const earlierSteps = tasks.slice(0, index).flatMap(task => task.steps);
    const earlier = toFittingRunSteps(earlierSteps, limit);
    const nothingPlayed = { started: [], running: undefined, stepRuns: [] };
    const within = toStepsWithinLimit(earlier, limit, nothingPlayed);
    return steps.length === 0 && within.length === earlier.length;
  });
}

function toPlannedPlay(played: PlayedTask): PlannedTask {
  return {
    entryKey: played.entryKey,
    taskId: played.task.id,
    steps: toTaskRunSteps(played),
    saves: toLooplessStepSaves(played),
  };
}

function toPlanOfTasks(playedTasks: PlayedTask[]): RunPlan {
  return {
    steps: playedTasks.flatMap(toTaskRunSteps),
    saves: playedTasks.flatMap(toLooplessStepSaves),
    places: [],
  };
}

function toEntryPlaces(routine: Routine, routines: RunRoutine[]): EntryPlace[] {
  return routine.entries.flatMap((entry, index) => {
    if ('task' in entry) {
      return [{ task: entry.task, routines }];
    }

    if ('view' in entry) {
      return [{ view: entry.view, routines }];
    }

    const { id: routineId, name, isArchived, announcesStart, announcesEnd } = entry.routine;
    const key = `${index}:${routineId}`;
    const inner = { key, name, routineId, announcesStart, announcesEnd };
    return isArchived ? [] : toEntryPlaces(entry.routine, [...routines, inner]);
  });
}

function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const done = { ...task, steps, status: 'done' as const, ...completion };
  return restartRecurringTask(done, { history, now });
}

function isTaskPlaying(task: Task, history: DayAndTimeHistory, now: string): boolean {
  const today = toUserDate(history, now);
  return isPlayedOn(task, { history, now, today });
}
