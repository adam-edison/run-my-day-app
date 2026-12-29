import type {
  AnnouncedRun,
  AnnouncementMoment,
  AnnouncementQueue,
  PlannedSound,
  QueuedAnnouncement,
  RunQueues,
} from './announcement.domain';
import { followRun, openAnnouncementQueue } from './announcement-queue.helpers';

export function followRuns(
  queues: RunQueues,
  runs: { runId: string; state: AnnouncedRun }[],
  { openedAt, now, sounds }: AnnouncementMoment & { openedAt: number }
): RunQueues {
  const listedIds = runs.map(({ runId }) => runId);
  const left = [...queues]
    .filter(([runId]) => !listedIds.includes(runId))
    .map(([runId, queue]) => ({ runId, due: toDueQueue(queue, now) }))
    .filter(({ due }) => toSoundEnd(due.announcements) > now);
  const leftEntries = left.map(({ runId, due }) => [runId, due] as const);
  const followed = new Map(leftEntries);

  for (const { runId, state } of runs) {
    const queue = queues.get(runId) ?? openAnnouncementQueue(openedAt);
    const due = [...followed.values()].flatMap(other => toDueQueue(other, now).announcements);
    const started = [...queues]
      .filter(([otherId]) => otherId !== runId && !followed.has(otherId))
      .flatMap(([, other]) => listStarted(other, now));
    const othersEndAt = toSoundEnd([...due, ...started]);
    const next = followRun(queue, state, { now, sounds, freeAt: Math.max(now, othersEndAt) });
    followed.set(runId, next);
  }

  return followed;
}

export function listPlannedSounds(queues: RunQueues): PlannedSound[] {
  return [...queues].flatMap(([runId, { announcements }]) =>
    announcements.flatMap(({ key, text, play }) =>
      play === null ? [] : [{ key: `${runId}:${key}`, text, ...play }]
    )
  );
}

export function isSoundAhead(
  runs: { state: AnnouncedRun }[],
  background: AnnouncedRun['background']
): boolean {
  const phases = runs.map(({ state }) => state.phase);
  const isPlaying = phases.includes('running') || phases.includes('waiting');
  return isPlaying || (background.length > 0 && !phases.includes('paused'));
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
