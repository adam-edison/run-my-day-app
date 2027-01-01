import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import type {
  AnnouncedRun,
  AnnouncementMoment,
  AnnouncementPlay,
  AnnouncementQueue,
  AnnouncementSounds,
  DueAnnouncement,
  FollowedPlace,
  QueuedAnnouncement,
  QueuePause,
} from './announcement.domain';
import { isRunAnnounced, toRunAnnouncements } from './run-announcements.helpers';

export const ANNOUNCEMENT_GAP_MILLISECONDS = 500;

export function openAnnouncementQueue(openedAt: number): AnnouncementQueue {
  return { openedAt, pause: null, pastPauses: [], announcements: [] };
}

export function followRun(
  queue: AnnouncementQueue,
  run: AnnouncedRun,
  { now, sounds, leadMilliseconds, freeAt = now }: AnnouncementMoment & { freeAt?: number }
): AnnouncementQueue {
  if (!isRunAnnounced(run) && run.blockAnnouncements === null) {
    return openAnnouncementQueue(queue.openedAt);
  }

  const followed = isRunAnnounced(run)
    ? toQueueAfterPause(queue, run, now)
    : toStartedQueue(queue, now);
  const openPauses = isPausedAt(run, now) ? [toQueuePause(followed, run, now)] : [];
  const announced = toRunAnnouncements(run, [...followed.pastPauses, ...openPauses]);
  const moment = { now, sounds, leadMilliseconds, freeAt };
  return followAnnouncements(followed, { announced, place: run }, moment);
}

export function followAnnouncements(
  queue: AnnouncementQueue,
  { announced, place }: { announced: DueAnnouncement[]; place: FollowedPlace },
  { now, sounds, leadMilliseconds = 0, freeAt }: AnnouncementMoment & { freeAt: number }
): AnnouncementQueue {
  const { openedAt, pastPauses } = queue;
  const pause = isPausedAt(place, now) ? toQueuePause(queue, place, now) : null;
  const right = withoutWrongGuesses(queue.announcements, announced, { place, now });
  const started = right.filter(({ play }) => isStarted(play, pause, now));
  const unsaid = toUnsaid(announced, openedAt, started);
  const waiting = toWaiting({ ...queue, announcements: right }, place, pause?.startedAt ?? now);
  const waitingLonger = withoutKeysOf(waiting, [...started, ...unsaid]);
  const startedFreeAt = toFreeAt(started);
  const nextFreeAt = Math.max(pause?.endsAt ?? freeAt, startedFreeAt);
  const next = [...waitingLonger, ...unsaid].map(announcement => {
    const playsFrom = toPlaysFrom(announcement, queue, { now, leadMilliseconds });
    return { ...announcement, playsFrom };
  });
  const announcements = [...started, ...lineUp(next, nextFreeAt, sounds)];
  return { openedAt, pause, pastPauses, announcements };
}

export function toFreeAt(announcements: Pick<QueuedAnnouncement, 'play'>[]): number {
  const freeTimes = announcements.flatMap(({ play }) =>
    play === null ? [] : [play.endsAt + ANNOUNCEMENT_GAP_MILLISECONDS]
  );
  return Math.max(0, ...freeTimes);
}

function toStartedQueue(queue: AnnouncementQueue, now: number): AnnouncementQueue {
  const announcements = queue.announcements.filter(({ play }) => isStarted(play, queue.pause, now));
  return { ...queue, pause: null, announcements };
}

function toQueueAfterPause(
  queue: AnnouncementQueue,
  place: FollowedPlace,
  now: number
): AnnouncementQueue {
  const { openedAt, pause, pastPauses } = queue;

  if (pause === null || (isPausedAt(place, now) && place.pausedAt === pause.startedAt)) {
    return queue;
  }

  if (isPauseEndedByStep(pause, place)) {
    return { ...queue, openedAt: Math.max(openedAt, place.currentStartedAt) };
  }

  const endsAt = Math.min(pause.endsAt, place.pausedAt ?? now);
  const { startedAt, heldFrom } = pause;
  return { ...queue, pastPauses: [...pastPauses, { startedAt, heldFrom, endsAt }] };
}

function toPlaysFrom(
  { key, dueAt }: DueAnnouncement,
  { announcements }: AnnouncementQueue,
  { now, leadMilliseconds }: { now: number; leadMilliseconds: number }
): number {
  const known = announcements.find(queued => queued.key === key && queued.dueAt === dueAt);
  return known?.playsFrom ?? (dueAt > now ? dueAt : now + leadMilliseconds);
}

function isPausedAt(place: FollowedPlace, now: number): boolean {
  return place.pausedAt !== null && toPauseEndsAt(place) > now;
}

function toQueuePause(
  { pause, announcements }: AnnouncementQueue,
  place: FollowedPlace,
  now: number
): QueuePause {
  const startedAt = place.pausedAt ?? now;
  const cutOff = announcements.filter(({ play }) => play === null || play.endsAt > startedAt);
  const heldFrom =
    pause?.startedAt === startedAt
      ? pause.heldFrom
      : Math.min(startedAt, ...cutOff.map(({ dueAt }) => dueAt));
  return { stepIndex: place.currentIndex, startedAt, heldFrom, endsAt: toPauseEndsAt(place) };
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
  { place, now }: { place: FollowedPlace; now: number }
): QueuedAnnouncement[] {
  const announcedKeys = announced.map(({ key }) => key);
  const known = new Set(announcedKeys);
  return queued.filter(({ key, dueAt, play }) => {
    const isSaid = play !== null && play.endsAt <= now;
    return isSaid || dueAt !== place.currentStartedAt || known.has(key);
  });
}

function toUnsaid(announced: DueAnnouncement[], openedAt: number, started: DueAnnouncement[]) {
  const sinceOpened = announced.filter(({ dueAt }) => dueAt >= openedAt);
  return withoutKeysOf(sinceOpened, started);
}

function toWaiting(queue: AnnouncementQueue, place: FollowedPlace, dueBy: number) {
  return isPauseEndedByStep(queue.pause, place)
    ? []
    : queue.announcements.filter(({ dueAt }) => dueAt <= dueBy);
}

function isPauseEndedByStep(pause: QueuePause | null, place: FollowedPlace): boolean {
  return (
    pause !== null && place.currentIndex > pause.stepIndex && place.currentStartedAt < pause.endsAt
  );
}

function withoutKeysOf(announcements: DueAnnouncement[], others: DueAnnouncement[]) {
  const otherKeys = others.map(({ key }) => key);
  const known = new Set(otherKeys);
  return announcements.filter(({ key }) => !known.has(key));
}

function lineUp(
  announcements: Omit<QueuedAnnouncement, 'play'>[],
  freeAt: number,
  { speechMilliseconds, defaultSoundMilliseconds }: AnnouncementSounds
): QueuedAnnouncement[] {
  let nextFreeAt = freeAt;
  return announcements.map(({ key, text, dueAt, playsFrom }) => {
    const startsAt = Math.max(playsFrom, nextFreeAt);
    const speechLength = speechMilliseconds.get(text);

    if (!Number.isFinite(startsAt)) {
      return { key, text, dueAt, playsFrom, play: null };
    }

    const sound = speechLength === undefined ? 'default' : 'speech';
    const endsAt = startsAt + (speechLength ?? defaultSoundMilliseconds);
    nextFreeAt = endsAt + ANNOUNCEMENT_GAP_MILLISECONDS;
    return { key, text, dueAt, playsFrom, play: { sound, startsAt, endsAt } };
  });
}
