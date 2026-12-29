import type {
  AnnouncedRun,
  AnnouncementMoment,
  AnnouncementQueue,
  PlannedSound,
  RunQueues,
} from './announcement.domain';
import { followRun, openAnnouncementQueue } from './announcement-queue.helpers';

export function followRuns(
  queues: RunQueues,
  runs: { runId: string; state: AnnouncedRun }[],
  { openedAt, now, sounds }: AnnouncementMoment & { openedAt: number }
): RunQueues {
  const playing = [...queues].filter(([, queue]) => toSoundEnd(queue, now) > now);
  const followed = new Map(playing);

  for (const { runId, state } of runs) {
    const queue = queues.get(runId) ?? openAnnouncementQueue(openedAt);
    followed.delete(runId);
    const otherEnds = [...followed.values()].map(other => toSoundEnd(other, now));
    const next = followRun(queue, state, { now, sounds, freeAt: Math.max(now, ...otherEnds) });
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

function toSoundEnd({ announcements }: AnnouncementQueue, now: number): number {
  const ends = announcements.map(({ play }) =>
    play !== null && play.startsAt <= now ? play.endsAt : 0
  );
  return Math.max(0, ...ends);
}
