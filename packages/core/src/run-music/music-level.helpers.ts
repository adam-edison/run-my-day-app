import type { RunQueues } from '../announcement/announcement.domain';
import { toVoiceMoment } from '../announcement/voice-moment.helpers';
import type { MusicMoment } from './run-music.domain';

export const MUSIC_LEAD_MILLISECONDS = 100;

const LONGEST_SILENCE_MILLISECONDS = 1000;

export function toMusicMoment(
  { queues, musicChangesAt }: { queues: RunQueues; musicChangesAt: number },
  now: number
): MusicMoment {
  const silentFrom = musicChangesAt - MUSIC_LEAD_MILLISECONDS;
  const silentUntil = musicChangesAt + LONGEST_SILENCE_MILLISECONDS;

  if (now >= silentFrom && now < silentUntil) {
    return { level: 'silent', changesAt: silentUntil };
  }

  const voice = toVoiceMoment(queues, { now, leadMilliseconds: MUSIC_LEAD_MILLISECONDS });
  const nextSilence = silentFrom > now ? silentFrom : Number.POSITIVE_INFINITY;
  const next = Math.min(voice.changesAt ?? Number.POSITIVE_INFINITY, nextSilence);
  return {
    level: voice.isSpeaking ? 'lowered' : 'full',
    changesAt: Number.isFinite(next) ? next : null,
  };
}
