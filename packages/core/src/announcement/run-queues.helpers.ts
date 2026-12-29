import type { RunListSnapshot } from '../routine-run/run-list.domain';
import { listRunStates } from '../routine-run/run-list-state.helpers';
import type {
  AnnouncementMoment,
  AnnouncementPlay,
  AnnouncementQueue,
  FollowedRuns,
  PlannedSound,
  QueuedAnnouncement,
  RunQueues,
} from './announcement.domain';
import { followRun, openAnnouncementQueue } from './announcement-queue.helpers';
import { listPausedRun, followBackgroundTask } from './background-queue.helpers';

export function toFollowedRuns(snapshot: RunListSnapshot): FollowedRuns {
  const { background, elsewhere } = snapshot.context;
  return { runs: listRunStates(snapshot), background, isElsewhere: elsewhere !== null };
}

export function followRuns(
  queues: RunQueues,
  { runs, background, isElsewhere }: FollowedRuns,
  { openedAt, now, sounds }: AnnouncementMoment & { openedAt: number }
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
    .filter(({ due }) => toSoundEnd(due.announcements) > now);
  const leftEntries = left.map(({ id, due }) => [id, due] as const);
  const followed = new Map(leftEntries);

  for (const { id, ...source } of listed) {
    const isRestored = 'run' in source && source.run.isRestored;
    const queue = queues.get(id) ?? openAnnouncementQueue(isRestored ? now : openedAt);
    const othersEndAt = toOthersEnd({ id, queues, followed }, now);
    const moment = { now, sounds, freeAt: Math.max(now, othersEndAt) };
    const next =
      'run' in source
        ? followRun(queue, source.run.state, moment)
        : followBackgroundTask(queue, { task: source.task, runs }, moment);
    followed.set(id, next);
  }

  return withoutOverlaps(followed, now);
}

export function listPlannedSounds(queues: RunQueues): PlannedSound[] {
  return [...queues].flatMap(([runId, { announcements }]) =>
    announcements.flatMap(({ key, text, play }) =>
      play === null ? [] : [{ key: `${runId}:${key}`, text, ...play }]
    )
  );
}

export function isSoundAhead({ runs, background }: FollowedRuns): boolean {
  const phases = runs.map(({ state }) => state.phase);
  const isPlaying = phases.includes('running') || phases.includes('waiting');
  return isPlaying || (background.length > 0 && listPausedRun(runs).length === 0);
}

function toOthersEnd(
  { id, queues, followed }: { id: string; queues: RunQueues; followed: RunQueues },
  now: number
): number {
  const due = [...followed.values()].flatMap(other => toDueQueue(other, now).announcements);
  const started = [...queues]
    .filter(([otherId]) => otherId !== id && !followed.has(otherId))
    .flatMap(([, other]) => listStarted(other, now));
  return toSoundEnd([...due, ...started]);
}

function withoutOverlaps(queues: RunQueues, now: number): RunQueues {
  const announcements = [...queues.values()].flatMap(queue => queue.announcements);
  const planned = announcements.flatMap(({ play }) => (play === null ? [] : [play]));
  const inOrder = planned.sort((one, other) => one.startsAt - other.startsAt);
  const plays = new Map<AnnouncementPlay, AnnouncementPlay>();
  let freeAt = 0;

  for (const play of inOrder) {
    const wait = play.startsAt > now ? Math.max(0, freeAt - play.startsAt) : 0;
    const endsAt = play.endsAt + wait;
    plays.set(play, { ...play, startsAt: play.startsAt + wait, endsAt });
    freeAt = Math.max(freeAt, endsAt);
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

function toSoundEnd(announcements: QueuedAnnouncement[]): number {
  const ends = announcements.map(({ play }) => play?.endsAt ?? 0);
  return Math.max(0, ...ends);
}
