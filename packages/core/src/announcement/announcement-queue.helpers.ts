import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import type {
  AnnouncedRun,
  AnnouncementMoment,
  AnnouncementPlay,
  AnnouncementQueue,
  AnnouncementSounds,
  DueAnnouncement,
  QueuedAnnouncement,
  QueuePause,
} from './announcement.domain';
import { isRunAnnounced, toRunAnnouncements } from './run-announcements.helpers';

export function openAnnouncementQueue(openedAt: number): AnnouncementQueue {
  return { openedAt, pause: null, announcements: [] };
}

export function followRun(
  queue: AnnouncementQueue,
  run: AnnouncedRun,
  { now, sounds, freeAt = now }: AnnouncementMoment & { freeAt?: number }
): AnnouncementQueue {
  const { openedAt } = queue;

  if (!isRunAnnounced(run)) {
    return openAnnouncementQueue(openedAt);
  }

  const pause = isPausedAt(run, now) ? toQueuePause(run, now) : null;
  const announced = toRunAnnouncements(run);
  const right = withoutWrongGuesses(queue.announcements, announced, { run, now });
  const started = right.filter(({ play }) => isStarted(play, pause, now));
  const unsaid = toUnsaid(announced, openedAt, started);
  const waiting = toWaiting({ ...queue, announcements: right }, run, pause?.startedAt ?? now);
  const waitingLonger = withoutKeysOf(waiting, [...started, ...unsaid]);
  const startedEnds = started.map(({ play }) => play?.endsAt ?? 0);
  const nextFreeAt = Math.max(pause?.endsAt ?? freeAt, ...startedEnds);
  const announcements = [...started, ...lineUp([...waitingLonger, ...unsaid], nextFreeAt, sounds)];
  return { openedAt, pause, announcements };
}

function isPausedAt(run: AnnouncedRun, now: number): boolean {
  return run.pausedAt !== null && toPauseEndsAt(run) > now;
}

function toQueuePause(run: AnnouncedRun, now: number): QueuePause {
  return {
    stepIndex: run.currentIndex,
    startedAt: run.pausedAt ?? now,
    endsAt: toPauseEndsAt(run),
  };
}

function isStarted(play: AnnouncementPlay | null, pause: QueuePause | null, now: number): boolean {
  if (play === null) {
    return false;
  }

  return pause === null ? play.startsAt <= now : play.endsAt <= pause.startedAt;
}

function withoutWrongGuesses(
  queued: QueuedAnnouncement[],
  announced: DueAnnouncement[],
  { run, now }: { run: AnnouncedRun; now: number }
): QueuedAnnouncement[] {
  const announcedKeys = announced.map(({ key }) => key);
  const known = new Set(announcedKeys);
  return queued.filter(({ key, dueAt, play }) => {
    const isSaid = play !== null && play.endsAt <= now;
    return isSaid || dueAt !== run.currentStartedAt || known.has(key);
  });
}

function toUnsaid(announced: DueAnnouncement[], openedAt: number, started: DueAnnouncement[]) {
  const sinceOpened = announced.filter(({ dueAt }) => dueAt >= openedAt);
  return withoutKeysOf(sinceOpened, started);
}

function toWaiting(queue: AnnouncementQueue, run: AnnouncedRun, dueBy: number) {
  return isPauseEndedByStep(queue.pause, run)
    ? []
    : queue.announcements.filter(({ dueAt }) => dueAt <= dueBy);
}

function isPauseEndedByStep(pause: QueuePause | null, run: AnnouncedRun): boolean {
  return (
    pause !== null && run.currentIndex > pause.stepIndex && run.currentStartedAt < pause.endsAt
  );
}

function withoutKeysOf(announcements: DueAnnouncement[], others: DueAnnouncement[]) {
  const otherKeys = others.map(({ key }) => key);
  const known = new Set(otherKeys);
  return announcements.filter(({ key }) => !known.has(key));
}

function lineUp(
  announcements: DueAnnouncement[],
  freeAt: number,
  { speechMilliseconds, defaultSoundMilliseconds }: AnnouncementSounds
): QueuedAnnouncement[] {
  let nextFreeAt = freeAt;
  return announcements.map(({ key, text, dueAt }) => {
    const startsAt = Math.max(dueAt, nextFreeAt);

    if (!Number.isFinite(startsAt)) {
      return { key, text, dueAt, play: null };
    }

    const speechLength = speechMilliseconds.get(text);
    const sound = speechLength === undefined ? 'default' : 'speech';
    nextFreeAt = startsAt + (speechLength ?? defaultSoundMilliseconds);
    return { key, text, dueAt, play: { sound, startsAt, endsAt: nextFreeAt } };
  });
}
