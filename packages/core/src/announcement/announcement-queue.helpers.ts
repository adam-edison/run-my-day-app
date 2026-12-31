import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import { toAnnouncementPlay } from './announcement-play.helpers';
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
  return { openedAt, pause: null, announcements: [] };
}

export function followRun(
  queue: AnnouncementQueue,
  run: AnnouncedRun,
  { now, sounds, freeAt = now }: AnnouncementMoment & { freeAt?: number }
): AnnouncementQueue {
  if (!isRunAnnounced(run)) {
    return openAnnouncementQueue(queue.openedAt);
  }

  const announced = toRunAnnouncements(run);
  return followAnnouncements(queue, { announced, place: run }, { now, sounds, freeAt });
}

export function followAnnouncements(
  queue: AnnouncementQueue,
  { announced, place }: { announced: DueAnnouncement[]; place: FollowedPlace },
  { now, sounds, freeAt }: AnnouncementMoment & { freeAt: number }
): AnnouncementQueue {
  const { openedAt } = queue;
  const pause = isPausedAt(place, now) ? toQueuePause(place, now) : null;
  const right = withoutWrongGuesses(queue.announcements, announced, { place, now });
  const started = right.filter(({ play }) => isStarted(play, pause, now));
  const unsaid = toUnsaid(announced, openedAt, started);
  const waiting = toWaiting({ ...queue, announcements: right }, place, pause?.startedAt ?? now);
  const waitingLonger = withoutKeysOf(waiting, [...started, ...unsaid]);
  const startedFreeAt = toFreeAt(started);
  const nextFreeAt = Math.max(pause?.endsAt ?? freeAt, startedFreeAt);
  const announcements = [...started, ...lineUp([...waitingLonger, ...unsaid], nextFreeAt, sounds)];
  return { openedAt, pause, announcements };
}

export function toFreeAt(announcements: Pick<QueuedAnnouncement, 'play'>[]): number {
  const freeTimes = announcements.flatMap(({ play }) =>
    play === null || play.sounds.length === 0 ? [] : [play.endsAt + ANNOUNCEMENT_GAP_MILLISECONDS]
  );
  return Math.max(0, ...freeTimes);
}

function isPausedAt(place: FollowedPlace, now: number): boolean {
  return place.pausedAt !== null && toPauseEndsAt(place) > now;
}

function toQueuePause(place: FollowedPlace, now: number): QueuePause {
  return {
    stepIndex: place.currentIndex,
    startedAt: place.pausedAt ?? now,
    endsAt: toPauseEndsAt(place),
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
  announcements: DueAnnouncement[],
  freeAt: number,
  sounds: AnnouncementSounds
): QueuedAnnouncement[] {
  let nextFreeAt = freeAt;
  return announcements.map(({ key, text, dueAt, startSounds }) => {
    const announcement = { key, text, dueAt, startSounds };
    const startsAt = Math.max(dueAt, nextFreeAt);

    if (!Number.isFinite(startsAt)) {
      return { ...announcement, play: null };
    }

    const play = toAnnouncementPlay(announcement, startsAt, sounds);
    const playFreeAt = toFreeAt([{ play }]);
    nextFreeAt = Math.max(nextFreeAt, playFreeAt);
    return { ...announcement, play };
  });
}
