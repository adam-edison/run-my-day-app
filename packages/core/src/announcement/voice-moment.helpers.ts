import type { AnnouncementPlay, RunQueues, VoiceMoment } from './announcement.domain';

const LONGEST_BREATH_MILLISECONDS = 1000;

export function toVoiceMoment(queues: RunQueues, now: number): VoiceMoment {
  const announcements = [...queues.values()].flatMap(queue => queue.announcements);
  const plays = announcements.flatMap(({ play }) => (play === null ? [] : [play]));
  const left = plays.filter(({ endsAt }) => endsAt > now);
  const [first, ...later] = left.sort((one, other) => one.startsAt - other.startsAt);

  if (first === undefined) {
    return { isSpeaking: false, changesAt: null };
  }

  return first.startsAt > now
    ? { isSpeaking: false, changesAt: first.startsAt }
    : { isSpeaking: true, changesAt: toSpeechEnd(first, later) };
}

function toSpeechEnd({ endsAt }: AnnouncementPlay, later: AnnouncementPlay[]): number {
  return later.reduce(
    (end, play) =>
      play.startsAt - end <= LONGEST_BREATH_MILLISECONDS ? Math.max(end, play.endsAt) : end,
    endsAt
  );
}
