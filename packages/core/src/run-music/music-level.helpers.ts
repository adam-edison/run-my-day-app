import type { RunQueues, Voice } from '../announcement/announcement.domain';
import { toVoiceMoment } from '../announcement/voice-moment.helpers';
import type { MusicMoment } from './run-music.domain';

export const MUSIC_LEAD_MILLISECONDS = 75;

const LONGEST_SILENCE_MILLISECONDS = 1000;
const FULL_PERCENT = 100;

export function toMusicMoment(
  { queues, musicChangesAt }: { queues: RunQueues; musicChangesAt: number },
  now: number
): MusicMoment {
  const moment = { now, leadMilliseconds: MUSIC_LEAD_MILLISECONDS };
  const { voice, changesAt: voiceChangesAt } = toVoiceMoment(queues, moment);
  const silentFrom = musicChangesAt - MUSIC_LEAD_MILLISECONDS;
  const silentUntil = musicChangesAt + LONGEST_SILENCE_MILLISECONDS;
  const isSilent = now >= silentFrom && now < silentUntil;
  const silenceChangesAt = isSilent ? silentUntil : silentFrom;
  const changes = [voiceChangesAt ?? Number.POSITIVE_INFINITY, silenceChangesAt];
  const next = Math.min(...changes.filter(at => at > now));
  return {
    levelPercent: isSilent ? 0 : toVoicePercent(voice),
    voice,
    changesAt: Number.isFinite(next) ? next : null,
  };
}

export function toRewindMilliseconds(
  { rewindsMusic, startsAt, endsAt, heardMilliseconds }: Voice,
  { now, isRunPaused }: { now: number; isRunPaused: boolean }
): number {
  const isSaidAgain = isRunPaused && now < endsAt;

  if (!rewindsMusic || isSaidAgain) {
    return 0;
  }

  return heardMilliseconds + Math.max(0, Math.min(now, endsAt) - startsAt);
}

function toVoicePercent(voice: Voice | null): number {
  if (voice === null) {
    return FULL_PERCENT;
  }

  return voice.announcementMusic === 'pause' ? 0 : voice.loweredMusicPercent;
}
