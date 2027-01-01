import { toChosenAnnouncementMusic } from '../run-music/announcement-music.helpers';
import { ANNOUNCEMENT_GAP_MILLISECONDS } from './announcement-queue.helpers';
import type { QueuedAnnouncement, RunQueues, Voice, VoiceMoment } from './announcement.domain';

export function toVoiceMoment(
  queues: RunQueues,
  { now, leadMilliseconds }: { now: number; leadMilliseconds: number }
): VoiceMoment {
  const voices = [...queues].flatMap(([id, { announcements }]) =>
    announcements.flatMap(announcement => toVoices(id, announcement))
  );
  const left = voices.filter(({ endsAt }) => endsAt > now);
  const [first] = left.sort((one, other) => one.startsAt - other.startsAt);

  if (first === undefined) {
    return { voice: null, changesAt: null };
  }

  const endsJustBefore = voices
    .map(({ endsAt }) => endsAt)
    .filter(at => at <= first.startsAt && first.startsAt - at <= ANNOUNCEMENT_GAP_MILLISECONDS);
  const pausesFrom = first.announcementMusic === 'pause' ? endsJustBefore : [];
  const speaksFrom = Math.min(first.startsAt - leadMilliseconds, ...pausesFrom);
  return speaksFrom > now
    ? { voice: null, changesAt: speaksFrom }
    : { voice: first, changesAt: first.endsAt };
}

export function toVoiceKey(queueId: string, { key }: Pick<QueuedAnnouncement, 'key'>): string {
  return `${queueId}:${key}`;
}

function toVoices(queueId: string, announcement: QueuedAnnouncement): Voice[] {
  const { play, heardMilliseconds = 0 } = announcement;

  if (play === null || play.sounds.length === 0) {
    return [];
  }

  const { startsAt, endsAt } = play;
  const music = toChosenAnnouncementMusic(announcement);
  const key = toVoiceKey(queueId, announcement);
  return [{ key, startsAt, endsAt, heardMilliseconds, ...music }];
}
