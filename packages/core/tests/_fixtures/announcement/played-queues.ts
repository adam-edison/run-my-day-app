import type { AnnouncementPlay, RunQueues } from '../../../src/announcement/announcement';
import type { AnnouncementMusicSettings } from '../../../src/run-music/announcement-music.domain';

export function toQueues(
  plays: (
    AnnouncementPlay | { sound: 'speech' | 'default'; startsAt: number; endsAt: number } | null
  )[],
  music: AnnouncementMusicSettings = {}
): RunQueues {
  const announcements = plays.map((play, index) => ({
    key: `step ${index}`,
    text: 'Shower',
    dueAt: 0,
    playsFrom: 0,
    ...music,
    play:
      play !== null && 'sound' in play
        ? { ...play, sounds: [{ ...play, sound: { type: play.sound, text: 'Shower' } }] }
        : play,
  }));
  return new Map([['morning', { openedAt: 0, pause: null, pastPauses: [], announcements }]]);
}
