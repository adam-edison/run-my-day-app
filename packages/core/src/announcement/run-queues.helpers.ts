import type { EventTime } from '../block-run/block-schedule.domain';
import { isDuringSleep } from '../block-run/sleep.helpers';
import type { ListedRunState, RunListSnapshot } from '../routine-run/run-list.domain';
import { listRunStates } from '../routine-run/run-list-state.helpers';
import type { AddedSound } from '../task/start-sound.domain';
import { isSpoken } from '../task/start-sound.helpers';
import { withLaterStart } from './announcement-play.helpers';
import type {
  AnnouncementMoment,
  AnnouncementPlay,
  AnnouncementQueue,
  AnnouncementSounds,
  FollowedRuns,
  PlannedSound,
  QueuedAnnouncement,
  RunQueues,
} from './announcement.domain';
import {
  ANNOUNCEMENT_GAP_MILLISECONDS,
  followRun,
  openAnnouncementQueue,
  toFreeAt,
} from './announcement-queue.helpers';
import { listPausedRun, followBackgroundTask } from './background-queue.helpers';
import { START_KEY, toPlannedAnnouncements } from './run-announcements.helpers';

const NEXT_PER_RUN = 10;

export function toFollowedRuns(snapshot: RunListSnapshot): FollowedRuns {
  const { background, elsewhere, sleep } = snapshot.context;
  const sleeps = [...sleep.over, ...sleep.times];
  const runs = listRunStates(snapshot).map(run => withoutEndsInSleep(run, sleeps));
  return { runs, background, sleeps, isElsewhere: elsewhere !== null };
}

export function followRuns(
  queues: RunQueues,
  { runs, background, sleeps, isElsewhere }: FollowedRuns,
  { openedAt, now, sounds, leadMilliseconds }: AnnouncementMoment & { openedAt: number }
): RunQueues {
  if (isElsewhere) {
    return new Map();
  }

  const listed = [
    ...runs.map(run => ({ id: run.runId, run })),
    ...background.map(task => ({ id: task.id, task })),
  ];
  const listedIds = listed.map(({ id }) => id);
  const left = [...queues]
    .filter(([id]) => !listedIds.includes(id))
    .map(([id, queue]) => ({ id, due: toDueQueue(queue, now) }))
    .filter(({ due }) => toFreeAt(due.announcements) > now);
  const leftEntries = left.map(({ id, due }) => [id, due] as const);
  const followed = new Map(leftEntries);

  for (const { id, ...source } of listed) {
    const isContinued = 'run' in source && source.run.isContinued;
    const queue = queues.get(id) ?? openAnnouncementQueue(isContinued ? now : openedAt);
    const othersFreeAt = toOthersFreeAt({ id, queues, followed }, now);
    const moment = { now, sounds, leadMilliseconds, freeAt: Math.max(now, othersFreeAt) };
    const next =
      'run' in source
        ? followRun(queue, source.run.state, moment)
        : followBackgroundTask(queue, { task: source.task, runs, sleeps }, moment);
    followed.set(id, next);
  }

  return withoutOverlaps(followed, now);
}

export function listPlannedSounds(queues: RunQueues): PlannedSound[] {
  return [...queues].flatMap(([runId, { announcements }]) =>
    announcements.flatMap(({ key, play }) => {
      const listKey = `${runId}:${key}`;
      const sounds = play?.sounds ?? [];
      return sounds.map((timed, index) => ({ ...timed, key: `${listKey}:${index}`, listKey }));
    })
  );
}

export function toStartsEndAt(queues: RunQueues, now: number): number {
  const announcements = [...queues.values()].flatMap(queue => queue.announcements);
  const spoken = announcements.filter(
    ({ key, dueAt }) => key.startsWith(START_KEY) && dueAt <= now
  );
  const ends = spoken.flatMap(({ play }) => (play === null ? [] : [play.endsAt]));
  return Math.max(now, ...ends);
}

export function listNextTexts(
  { runs }: FollowedRuns,
  { speechMilliseconds }: AnnouncementSounds
): string[] {
  const texts = runs.flatMap(({ state }) => {
    const planned = toPlannedAnnouncements(state).filter(isSpoken);
    const plannedTexts = planned.map(({ text }) => text);
    return plannedTexts.filter(text => speechMilliseconds.has(text)).slice(0, NEXT_PER_RUN);
  });
  return [...new Set(texts)];
}

export function listNextSounds({ runs }: FollowedRuns): AddedSound[] {
  return runs.flatMap(({ state }) => {
    const planned = toPlannedAnnouncements(state).slice(0, NEXT_PER_RUN);
    const sounds = planned.flatMap(({ startSounds = [] }) => startSounds);
    return sounds.filter(sound => sound.type !== 'announcement');
  });
}

export function isSoundAhead({ runs, background }: FollowedRuns): boolean {
  const phases = runs.map(({ state }) => state.phase);
  const isPlaying = phases.includes('running') || phases.includes('waiting');
  return isPlaying || (background.length > 0 && listPausedRun(runs).length === 0);
}

function withoutEndsInSleep(
  { runId, isContinued, backgroundEndTimes, state }: ListedRunState,
  sleeps: EventTime[]
): FollowedRuns['runs'][number] {
  const silentTimes = backgroundEndTimes.filter(endedAt => isDuringSleep(endedAt, sleeps));
  const isSilentEnd = state.phase === 'complete' && silentTimes.includes(state.currentStartedAt);
  const completedInnerRuns = state.completedInnerRuns.filter(
    ({ completedAt }) => !silentTimes.includes(completedAt)
  );
  const announcesEnd = isSilentEnd ? false : state.announcesEnd;
  return { runId, isContinued, state: { ...state, announcesEnd, completedInnerRuns } };
}

function toOthersFreeAt(
  { id, queues, followed }: { id: string; queues: RunQueues; followed: RunQueues },
  now: number
): number {
  const due = [...followed.values()].flatMap(other => toDueQueue(other, now).announcements);
  const started = [...queues]
    .filter(([otherId]) => otherId !== id && !followed.has(otherId))
    .flatMap(([, other]) => listStarted(other, now));
  return toFreeAt([...due, ...started]);
}

function withoutOverlaps(queues: RunQueues, now: number): RunQueues {
  const announcements = [...queues.values()].flatMap(queue => queue.announcements);
  const planned = announcements.flatMap(({ play }) =>
    play === null || play.sounds.length === 0 ? [] : [play]
  );
  const inOrder = planned.sort((one, other) => one.startsAt - other.startsAt);
  const plays = new Map<AnnouncementPlay, AnnouncementPlay>();
  let freeAt = 0;

  for (const play of inOrder) {
    const wait = play.startsAt > now ? Math.max(0, freeAt - play.startsAt) : 0;
    const moved = withLaterStart(play, wait);
    plays.set(play, moved);
    freeAt = Math.max(freeAt, moved.endsAt + ANNOUNCEMENT_GAP_MILLISECONDS);
  }

  const entries = [...queues].map(([id, queue]) => {
    const moved = queue.announcements.map(announcement => {
      const { play } = announcement;
      return { ...announcement, play: play === null ? null : (plays.get(play) ?? play) };
    });
    return [id, { ...queue, announcements: moved }] as const;
  });
  return new Map(entries);
}

function toDueQueue(queue: AnnouncementQueue, now: number): AnnouncementQueue {
  return { ...queue, announcements: queue.announcements.filter(({ dueAt }) => dueAt <= now) };
}

function listStarted({ announcements }: AnnouncementQueue, now: number): QueuedAnnouncement[] {
  return announcements.filter(({ play }) => play !== null && play.startsAt <= now);
}
