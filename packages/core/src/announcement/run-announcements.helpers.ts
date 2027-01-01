import { listRoutinesOfTask } from '../routine-run/inner-run.helpers';
import type { RoutineRunPhase } from '../routine-run/routine-run.domain';
import type { RunRoutine, RunStep } from '../routine-run/run-step.domain';
import type { AnnouncementMusicSettings } from '../run-music/announcement-music.domain';
import { toAnnouncementMusicSettings } from '../run-music/announcement-music.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type {
  AnnouncedRun,
  AnnouncementKind,
  DueAnnouncement,
  PauseSpan,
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
import { toBlockEnds, toBlockStarts, toBlockWarnings } from './block-announcements.helpers';
import { toPlayOrder } from './play-order.helpers';
import {
  toCurrentMusicSettings,
  toRootRoutine,
  toRoutinePath,
  toRoutineSpan,
  toStepRoutine,
} from './routine-path.helpers';

const announcedPhases = new Set<RoutineRunPhase>(['running', 'paused', 'waiting', 'complete']);

const kindsInOrder: AnnouncementKind[] = [
  'blockEnd',
  'blockStart',
  'overbooked',
  'end',
  'start',
  'resuming',
  'step',
  'blockWarning',
];

const kindsAtStop: AnnouncementKind[] = ['blockEnd', 'end'];

export const START_KEY = 'start:';

export function isRunAnnounced({ phase }: Pick<AnnouncedRun, 'phase'>): boolean {
  return announcedPhases.has(phase);
}

export function toRunAnnouncements(run: AnnouncedRun, pauses: PauseSpan[] = []): DueAnnouncement[] {
  if (!isRunAnnounced(run)) {
    const ends = toPlannedAnnouncements(run);
    return withoutSilentEnds(ends, run).map(toDue);
  }

  const stopsAt = toStopsAt(run);
  const beforeStop = toPlannedAnnouncements(run, pauses).filter(
    ({ kind, dueAt }) => dueAt < stopsAt || (kindsAtStop.includes(kind) && dueAt === stopsAt)
  );
  const planned = withoutSilentEnds([...toPastEnds(run), ...beforeStop], run);
  const timed = planned.filter(({ dueAt }) => Number.isFinite(dueAt));
  const inOrder = timed.sort(
    (one, other) =>
      one.dueAt - other.dueAt || kindsInOrder.indexOf(one.kind) - kindsInOrder.indexOf(other.kind)
  );
  return inOrder.map(toDue);
}

export function toPlannedAnnouncements(
  run: AnnouncedRun,
  pauses: PauseSpan[] = []
): PlannedAnnouncement[] {
  if (!isRunAnnounced(run)) {
    const ends = run.phase === 'stopped' ? toBlockEnds(run, run.currentStartedAt) : [];
    const current = toCurrentMusicSettings(run);
    return ends.map(announcement => ({ ...announcement, ...current }));
  }

  const order = toPlayOrder(run);
  const planned = { ...run, steps: order.steps };
  const paths = order.steps.map(step => toRoutinePath(planned, step));
  const span = toRoutineSpan(paths);
  const openKeys = listOpenKeys(planned, order);
  const listEndsAt = order.moments.at(-1)?.dueAt ?? run.currentStartedAt;
  const workEndsAt = run.isBlockRepeating ? Number.POSITIVE_INFINITY : listEndsAt;
  const played = order.moments.flatMap(moment => {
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
      ...order.steps.slice(index, index + 1).flatMap(step => {
        const routine = toStepRoutine(planned, step);
        return toStepAnnouncements(step, moment, routine);
      }),
    ];
  });
  const current = toCurrentMusicSettings(run);
  const starts = toBlockStarts(run);
  const ends = [...toBlockWarnings(run, workEndsAt, pauses), ...toBlockEnds(run, workEndsAt)];
  return [
    ...starts.map(announcement => ({ ...announcement, ...current })),
    ...played,
    ...ends.map(announcement => ({ ...announcement, ...current })),
  ];
}

export function toStepAnnouncements(
  step: RunStep,
  { index, dueAt }: Pick<StepMoment, 'index' | 'dueAt'>,
  routine: AnnouncementMusicSettings = {}
): PlannedAnnouncement[] {
  const { entryKey, taskTitle, stepTitle, isResumed, startSounds } = step;
  const key = `${index}:${entryKey}`;
  const startText = toStepStartText(stepTitle);
  const music = toAnnouncementMusicSettings(routine);
  const resuming = {
    kind: 'resuming' as const,
    key: `${key}:resuming`,
    text: toResumingText(taskTitle),
    dueAt,
    ...music,
  };
  const start = {
    kind: 'step' as const,
    key: `${key}:step`,
    text: startText,
    dueAt,
    startSounds,
    ...music,
  };
  const isStartAnnounced = isAnnouncementOn(step.announcesStart) && startSounds?.length !== 0;
  return [
    ...(isResumed === true && isAnnouncementOn(step.announcesResuming) ? [resuming] : []),
    ...(isStartAnnounced ? [start] : []),
  ];
}

function withoutSilentEnds(
  planned: PlannedAnnouncement[],
  { silentEndTimes = [] }: AnnouncedRun
): PlannedAnnouncement[] {
  return planned.filter(
    ({ kind, dueAt }) => !kindsAtStop.includes(kind) || !silentEndTimes.includes(dueAt)
  );
}

function toDue({ kind: _kind, ...announcement }: PlannedAnnouncement): DueAnnouncement {
  return announcement;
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
  return announced.map(({ key, name, ...settings }) => ({
    kind: 'end',
    key: `end:${key}`,
    text: toRoutineCompleteText(name),
    dueAt,
    ...toAnnouncementMusicSettings(settings),
  }));
}

function toStarts(routines: RunRoutine[], dueAt: number): PlannedAnnouncement[] {
  const announced = routines.filter(({ announcesStart }) => isAnnouncementOn(announcesStart));
  return announced.map(({ key, name, ...settings }) => ({
    kind: 'start',
    key: `${START_KEY}${key}`,
    text: toRoutineStartText(name),
    dueAt,
    ...toAnnouncementMusicSettings(settings),
  }));
}

function listOpenKeys(run: AnnouncedRun, { openTaskIds }: PlayOrder): Set<string> {
  const paths = openTaskIds.map(id => [toRootRoutine(run), ...listRoutinesOfTask(run, id)]);
  const keys = paths.flat().map(({ key, runId = key }) => runId);
  return new Set(keys);
}
