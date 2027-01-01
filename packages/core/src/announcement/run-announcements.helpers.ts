import { listRoutines, listRoutinesOfTask } from '../routine-run/inner-run.helpers';
import type { RoutineRunPhase } from '../routine-run/routine-run.domain';
import type { RunRoutine, RunStep } from '../routine-run/run-step.domain';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type {
  AnnouncedRun,
  AnnouncementKind,
  DueAnnouncement,
  PlannedAnnouncement,
  PlayOrder,
  StepMoment,
} from './announcement.domain';
import {
  toResumingText,
  toRoutineCompleteText,
  toRoutineStartText,
  toStepStartText,
} from './announcement-texts.helpers';
import { toNextStop } from '../block-run/block-room.helpers';
import { toPlayOrder } from './play-order.helpers';

const announcedPhases = new Set<RoutineRunPhase>(['running', 'paused', 'waiting', 'complete']);

const kindsInOrder: AnnouncementKind[] = ['end', 'start', 'resuming', 'step'];

export const START_KEY = 'start:';

export function isRunAnnounced({ phase }: Pick<AnnouncedRun, 'phase'>): boolean {
  return announcedPhases.has(phase);
}

export function toRunAnnouncements(run: AnnouncedRun): DueAnnouncement[] {
  if (!isRunAnnounced(run)) {
    return [];
  }

  const stopsAt = toStopsAt(run);
  const beforeStop = toPlannedAnnouncements(run).filter(
    ({ kind, dueAt }) => dueAt < stopsAt || (kind === 'end' && dueAt === stopsAt)
  );
  const planned = [...toPastEnds(run), ...beforeStop];
  const timed = planned.filter(({ dueAt }) => Number.isFinite(dueAt));
  const inOrder = timed.sort(
    (one, other) =>
      one.dueAt - other.dueAt || kindsInOrder.indexOf(one.kind) - kindsInOrder.indexOf(other.kind)
  );
  return inOrder.map(({ kind: _kind, ...announcement }) => announcement);
}

export function toPlannedAnnouncements(run: AnnouncedRun): PlannedAnnouncement[] {
  if (!isRunAnnounced(run)) {
    return [];
  }

  const order = toPlayOrder(run);
  const played = { ...run, steps: order.steps };
  const paths = order.steps.map(step => toRoutinePath(played, step));
  const span = toRoutineSpan(paths);
  const openKeys = listOpenKeys(played, order);
  return order.moments.flatMap(moment => {
    const { index, dueAt, endedIndex } = moment;
    const ended = endedIndex === null ? [] : (paths[endedIndex] ?? []);
    const over = ended.filter(
      ({ key }) => span.lastIndexes.get(key) === endedIndex && !openKeys.has(key)
    );
    const innerFirst = [...over].reverse();
    const started = (paths[index] ?? []).filter(({ key }) => span.firstIndexes.get(key) === index);
    return [
      ...toEnds(innerFirst, dueAt),
      ...toStarts(started, dueAt),
      ...order.steps.slice(index, index + 1).flatMap(step => toStepAnnouncements(step, moment)),
    ];
  });
}

export function toStepAnnouncements(
  step: RunStep,
  { index, dueAt }: Pick<StepMoment, 'index' | 'dueAt'>
): PlannedAnnouncement[] {
  const { entryKey, taskTitle, stepTitle, isResumed, startSounds } = step;
  const key = `${index}:${entryKey}`;
  const startText = toStepStartText(stepTitle);
  const resuming = {
    kind: 'resuming' as const,
    key: `${key}:resuming`,
    text: toResumingText(taskTitle),
    dueAt,
  };
  const start = { kind: 'step' as const, key: `${key}:step`, text: startText, dueAt, startSounds };
  const isStartAnnounced = isAnnouncementOn(step.announcesStart) && startSounds?.length !== 0;
  return [
    ...(isResumed === true && isAnnouncementOn(step.announcesResuming) ? [resuming] : []),
    ...(isStartAnnounced ? [start] : []),
  ];
}

function toStopsAt({ blockEndsAt, nextBlock }: AnnouncedRun): number {
  const nextBlockStartsAt = nextBlock?.startsAt ?? null;
  return toNextStop({ blockEndsAt, bufferMinutes: 0, nextBlockStartsAt });
}

function toPastEnds(run: AnnouncedRun): PlannedAnnouncement[] {
  const routines = run.steps.flatMap(step => step.routines);
  const innerEnds = run.completedInnerRuns.flatMap(({ runId, completedAt }) => {
    const routine = routines.find(candidate => candidate.runId === runId);
    return routine === undefined ? [] : toEnds([{ ...routine, key: runId }], completedAt);
  });
  const isOver = run.phase === 'complete' && run.steps.length > 0;
  const root = isOver ? [toRootRoutine(run)] : [];
  return [...innerEnds, ...toEnds(root, run.currentStartedAt)];
}

function toEnds(routines: RunRoutine[], dueAt: number): PlannedAnnouncement[] {
  const announced = routines.filter(({ announcesEnd }) => isAnnouncementOn(announcesEnd));
  return announced.map(({ key, name }) => ({
    kind: 'end',
    key: `end:${key}`,
    text: toRoutineCompleteText(name),
    dueAt,
  }));
}

function toStarts(routines: RunRoutine[], dueAt: number): PlannedAnnouncement[] {
  const announced = routines.filter(({ announcesStart }) => isAnnouncementOn(announcesStart));
  return announced.map(({ key, name }) => ({
    kind: 'start',
    key: `${START_KEY}${key}`,
    text: toRoutineStartText(name),
    dueAt,
  }));
}

function toRoutineSpan(paths: RunRoutine[][]) {
  const firstIndexes = new Map<string, number>();
  const lastIndexes = new Map<string, number>();

  for (const [index, path] of paths.entries()) {
    for (const { key } of path) {
      firstIndexes.set(key, firstIndexes.get(key) ?? index);
      lastIndexes.set(key, index);
    }
  }

  return { firstIndexes, lastIndexes };
}

function listOpenKeys(run: AnnouncedRun, { openTaskIds }: PlayOrder): Set<string> {
  const paths = openTaskIds.map(id => [toRootRoutine(run), ...listRoutinesOfTask(run, id)]);
  const keys = paths.flat().map(({ key, runId = key }) => runId);
  return new Set(keys);
}

function toRoutinePath(run: AnnouncedRun, step: RunStep): RunRoutine[] {
  const inner = listRoutines(run, step).map(routine => ({
    ...routine,
    key: routine.runId ?? routine.key,
  }));
  return [toRootRoutine(run), ...inner];
}

function toRootRoutine({ name, announcesStart, announcesEnd }: AnnouncedRun): RunRoutine {
  return { key: 'run', name, announcesStart, announcesEnd };
}
