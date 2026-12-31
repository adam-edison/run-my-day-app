import type { RunQueues, VoiceMoment } from './announcement.domain';

export function toVoiceMoment(queues: RunQueues, now: number): VoiceMoment {
  const announcements = [...queues.values()].flatMap(queue => queue.announcements);
  const plays = announcements.flatMap(({ play }) => (play === null ? [] : [play]));
  const left = plays.filter(({ endsAt }) => endsAt > now);
  const [first] = left.sort((one, other) => one.startsAt - other.startsAt);

  if (first === undefined) {
    return { isSpeaking: false, changesAt: null };
  }

  return first.startsAt > now
    ? { isSpeaking: false, changesAt: first.startsAt }
    : { isSpeaking: true, changesAt: first.endsAt };
}
