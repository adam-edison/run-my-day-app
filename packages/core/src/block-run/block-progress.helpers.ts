import type { BlockProgress, PlannedEntry, PlayedStep } from './block-plan.domain';

export const firstBlockProgress: BlockProgress = {
  position: 0,
  hasPassPlayed: false,
  playCount: 0,
  passCount: 0,
  entryRun: null,
  completedTaskIds: [],
  outTaskIds: [],
  skippedLoops: [],
  stoppedTasks: [],
};

export function toProgressAfterStep(
  progress: BlockProgress,
  { outcome, playedSeconds }: PlayedStep
): BlockProgress {
  const { entryRun, skippedLoops } = progress;
  const [step] = entryRun?.steps ?? [];

  if (entryRun === null || step === undefined) {
    return progress;
  }

  const { taskId, stepId, entryKey } = step;
  const skipped = outcome === 'skipped' ? [{ taskId, stepId }] : [];
  const steps = entryRun.steps.slice(1);
  const after = {
    ...progress,
    hasPassPlayed: true,
    skippedLoops: [...skippedLoops, ...skipped],
    entryRun: {
      ...entryRun,
      steps,
      stepCount: entryRun.stepCount + 1,
      playedSeconds: entryRun.playedSeconds + playedSeconds,
    },
  };
  return steps[0]?.entryKey === entryKey ? after : toProgressAfterTask(after, taskId);
}

export function toProgressAfterTaskSkip(
  progress: BlockProgress,
  playedSeconds: number
): BlockProgress {
  const { entryRun } = progress;
  const [step] = entryRun?.steps ?? [];

  if (entryRun === null || step === undefined) {
    return progress;
  }

  const laterSteps = entryRun.steps.filter(({ entryKey }) => entryKey !== step.entryKey);
  const cut = { ...progress, entryRun: { ...entryRun, steps: [step, ...laterSteps] } };
  return toProgressAfterStep(cut, { outcome: 'skipped', playedSeconds });
}

export function toProgressAfterLeave(progress: BlockProgress): BlockProgress {
  const { entryRun, outTaskIds } = progress;
  const [step] = entryRun?.steps ?? [];

  if (entryRun === null || step === undefined) {
    return progress;
  }

  const steps = entryRun.steps.filter(({ entryKey }) => entryKey !== step.entryKey);
  const stepCount = entryRun.stepCount + 1;
  return {
    ...progress,
    hasPassPlayed: true,
    outTaskIds: [...outTaskIds, step.taskId],
    entryRun: { ...entryRun, steps, stepCount },
  };
}

export function toProgressAfterInterruption(
  progress: BlockProgress,
  playedSeconds: number
): BlockProgress {
  const { entryRun } = progress;
  const [step, ...laterSteps] = entryRun?.steps ?? [];

  if (entryRun === null || step === undefined) {
    return progress;
  }

  const elapsedSeconds = (step.elapsedSeconds ?? 0) + playedSeconds;
  return {
    ...progress,
    entryRun: {
      ...entryRun,
      steps: [{ ...step, elapsedSeconds }, ...laterSteps],
      playedSeconds: entryRun.playedSeconds + playedSeconds,
    },
  };
}

export function toProgressAfterEntry(entry: PlannedEntry, progress: BlockProgress): BlockProgress {
  const { position, entryRun, stoppedTasks } = progress;
  const closed = { ...progress, position: position + 1, entryRun: null };
  const [step] = entryRun?.steps ?? [];

  if ('routine' in entry || step === undefined) {
    return closed;
  }

  const { viewKey } = entry;
  const { taskId, entryKey } = step;
  const others = stoppedTasks.filter(
    stopped => stopped.taskId !== taskId && stopped.viewKey !== viewKey
  );
  return { ...closed, stoppedTasks: [...others, { viewKey, taskId, entryKey }] };
}

export function toProgressAfterViewStop(
  entry: PlannedEntry,
  progress: BlockProgress,
  playedSeconds: number
): BlockProgress {
  const interrupted = toProgressAfterInterruption(progress, playedSeconds);
  return toProgressAfterEntry(entry, { ...interrupted, hasPassPlayed: true });
}

export function listUnfinishedStepIds({ entryRun, skippedLoops }: BlockProgress): string[] {
  const [step, ...laterSteps] = entryRun?.steps ?? [];
  const later = laterSteps.filter(({ entryKey }) => entryKey === step?.entryKey);
  const skipped = skippedLoops.filter(({ taskId }) => taskId === step?.taskId);
  return [...later, ...skipped].map(({ stepId }) => stepId);
}

function toProgressAfterTask(progress: BlockProgress, taskId: string): BlockProgress {
  const { completedTaskIds, outTaskIds, skippedLoops } = progress;
  const stoppedTasks = progress.stoppedTasks.filter(stopped => stopped.taskId !== taskId);
  const hasSkippedLoop = skippedLoops.some(loop => loop.taskId === taskId);
  return hasSkippedLoop
    ? { ...progress, stoppedTasks, outTaskIds: [...outTaskIds, taskId] }
    : { ...progress, stoppedTasks, completedTaskIds: [...completedTaskIds, taskId] };
}
