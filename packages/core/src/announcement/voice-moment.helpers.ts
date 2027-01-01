import type { RunQueues, VoiceMoment } from './announcement.domain';

export function toVoiceMoment(
  queues: RunQueues,
  { now, leadMilliseconds }: { now: number; leadMilliseconds: number }
): VoiceMoment {
  const announcements = [...queues.values()].flatMap(queue => queue.announcements);
  const plays = announcements.flatMap(({ play }) => (play === null ? [] : [play]));
  const left = plays.filter(({ sounds, endsAt }) => sounds.length > 0 && endsAt > now);
  const [first] = left.sort((one, other) => one.startsAt - other.startsAt);

  if (first === undefined) {
    return { isSpeaking: false, changesAt: null };
  }

  const speaksFrom = first.startsAt - leadMilliseconds;
  return speaksFrom > now
    ? { isSpeaking: false, changesAt: speaksFrom }
    : { isSpeaking: true, changesAt: first.endsAt };
}
