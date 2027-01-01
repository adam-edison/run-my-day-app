import type { RunStep } from '../routine-run/run-step.domain';
import { isStoppedByView, toExpectedSeconds } from '../routine-run/run-time.helpers';
import type {
  BlockMoment,
  BlockPlay,
  BlockProgress,
  EntryRun,
  NextStep,
  PassAhead,
  PlannedEntry,
  StepAhead,
} from './block-plan.domain';
import {
  firstBlockProgress,
  toProgressAfterEntry,
  toProgressAfterStep,
  toProgressAfterViewStop,
} from './block-progress.helpers';
import { toListsAfterLoop, toListsAfterStop, toListsAfterTask } from './block-task-lists.helpers';
import { toRoutineEntrySteps } from './routine-entry.helpers';
import { isViewLimitReached, toNextTaskSteps, withViewTime } from './view-entry.helpers';

const emptyEntryRun: EntryRun = { steps: [], taskIds: [], stepCount: 0, playedSeconds: 0 };

export function toNextStep({ plan, progress }: BlockPlay, moment: BlockMoment): NextStep {
  const entry = plan.entries[progress.position];

  if (entry === undefined) {
    return plan.isRepeating && progress.hasPassPlayed
      ? toNextStep({ plan, progress: toNextPass(progress) }, moment)
      : { type: 'over', progress };
  }

  const opened = toOpenedProgress(entry, progress, moment);
  const [step] = opened.entryRun?.steps ?? [];

  if (step !== undefined && !isLimitReached(entry, opened)) {
    return { type: 'step', step: withViewTime(step, entry, opened), progress: opened };
  }

  return toNextStep({ plan, progress: toProgressAfterEntry(entry, opened) }, moment);
}

export function listStepsAhead(
  play: BlockPlay,
  moment: BlockMoment,
  availableSeconds?: number
): RunStep[] {
  return toPassAhead(play, moment, availableSeconds).steps.map(({ step }) => step);
}

export function toPassAhead(
  { plan, progress }: BlockPlay,
  moment: BlockMoment,
  availableSeconds = Number.POSITIVE_INFINITY
): PassAhead {
  const onePass = { ...plan, isRepeating: false };
  const steps: StepAhead[] = [];
  let secondsLeft = availableSeconds;
  let ahead = moment;
  let next = toNextStep({ plan: onePass, progress }, ahead);

  while (next.type === 'step' && secondsLeft > 0) {
    const { step, progress: opened } = next;
    const played = toExpectedPlay({ plan, progress: opened }, step, ahead);
    steps.push({ step, openSteps: opened.entryRun?.steps ?? [] });
    secondsLeft -= played.seconds;
    ahead = played.moment;
    next = toNextStep({ plan: onePass, progress: played.progress }, ahead);
  }

  return { steps, progress: toNextPass(next.progress), moment: ahead };
}

export function toEndedProgress({ plan, progress }: BlockPlay, moment: BlockMoment): BlockProgress {
  const viewTaskIds = [...moment.viewTasks.values()].flat().map(task => task.id);
  const routineTaskIds = plan.entries.flatMap(entry => {
    const steps = 'routine' in entry ? toRoutineEntrySteps(entry, firstBlockProgress, moment) : [];
    return steps.map(step => step.taskId);
  });
  const { completedTaskIds, outTaskIds, playCount } = progress;
  const known = new Set([...outTaskIds, ...completedTaskIds, ...viewTaskIds, ...routineTaskIds]);
  return { ...firstBlockProgress, playCount, outTaskIds: [...known] };
}

export function hasNewWork(play: BlockPlay, moment: BlockMoment): boolean {
  const next = toNextStep(play, moment);
  return next.type === 'step';
}

function toNextPass(progress: BlockProgress): BlockProgress {
  const { passCount } = progress;
  return { ...progress, position: 0, passCount: passCount + 1, hasPassPlayed: false };
}

function toOpenedProgress(
  entry: PlannedEntry,
  progress: BlockProgress,
  moment: BlockMoment
): BlockProgress {
  const { entryRun, playCount } = progress;

  if ('routine' in entry) {
    const steps = entryRun === null ? toRoutineEntrySteps(entry, progress, moment) : [];
    return entryRun === null
      ? { ...progress, playCount: playCount + 1, entryRun: { ...emptyEntryRun, steps } }
      : progress;
  }

  const viewRun = entryRun ?? emptyEntryRun;

  if (viewRun.steps.length > 0 || isViewLimitReached(entry, viewRun)) {
    return { ...progress, entryRun: viewRun };
  }

  const steps = toNextTaskSteps(entry, progress, moment);
  const newTaskIds = steps.slice(0, 1).map(({ taskId }) => taskId);
  const taskIds = [...viewRun.taskIds, ...newTaskIds];
  return { ...progress, playCount: playCount + 1, entryRun: { ...viewRun, steps, taskIds } };
}

function isLimitReached(entry: PlannedEntry, { entryRun }: BlockProgress): boolean {
  return !('routine' in entry) && entryRun !== null && isViewLimitReached(entry, entryRun);
}

function isTaskEnd({ entryRun, completedTaskIds }: BlockProgress, step: RunStep): boolean {
  const [nextStep] = entryRun?.steps ?? [];
  return nextStep?.entryKey !== step.entryKey && completedTaskIds.includes(step.taskId);
}

function toExpectedPlay({ plan, progress }: BlockPlay, step: RunStep, moment: BlockMoment) {
  const entry = plan.entries[progress.position];
  const playedSeconds = step.runsInBackground === true ? 0 : toExpectedSeconds(step);

  if (entry !== undefined && isStoppedByView(step)) {
    return {
      seconds: playedSeconds,
      progress: toProgressAfterViewStop(entry, progress, playedSeconds),
      moment: { ...moment, ...toListsAfterStop(moment, step, playedSeconds) },
    };
  }

  const after = toProgressAfterStep(progress, { outcome: 'done', playedSeconds });
  const lists = isTaskEnd(after, step)
    ? toListsAfterTask(moment, step.taskId)
    : toListsAfterLoop(moment, step);
  return { seconds: playedSeconds, progress: after, moment: { ...moment, ...lists } };
}
