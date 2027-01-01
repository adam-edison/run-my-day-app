import { toCurrentTrack } from '../music-queue/music-queue.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import type { HeardPart, MusicPlayerContext } from './music-player.domain';

const PLAY_SECONDS = 30;
const ROUNDING_SECONDS = 0.001;

export const nothingHeard: HeardPart = { seconds: 0, heardSeconds: 0, isPlayRecorded: false };

export function withHeardUntil(context: MusicPlayerContext, seconds: number): MusicPlayerContext {
  const addedSeconds = Math.max(0, seconds - context.seconds);
  return { ...context, seconds, heardSeconds: context.heardSeconds + addedSeconds };
}

export function isPlayDue(context: MusicPlayerContext): boolean {
  const { track } = toCurrentTrack(context.queue);
  return hasHeardPlay(context, track.lengthInSeconds);
}

export function isPlayDueAtEnd(context: MusicPlayerContext): boolean {
  return context.heardSeconds > 0 && hasHeardPlay(context, context.seconds);
}

export function toSecondsAfterVoice(
  { stoppedAt, earliest }: { stoppedAt: number; earliest: number },
  rewindSeconds: number
): number {
  return Math.max(earliest, stoppedAt - rewindSeconds);
}

export function toPlayedTrack({ queue }: MusicPlayerContext): PlaylistTrack {
  const { playlistTrack, track } = toCurrentTrack(queue);
  return playlistTrack ?? track;
}

function hasHeardPlay({ heardSeconds, isPlayRecorded }: HeardPart, lengthInSeconds: number) {
  const neededSeconds = Math.min(PLAY_SECONDS, lengthInSeconds) - ROUNDING_SECONDS;
  return !isPlayRecorded && heardSeconds >= neededSeconds;
}
