import type { AnnouncementPlay, RunQueues } from '../../../src/announcement/announcement';

export function toQueues(plays: (AnnouncementPlay | null)[]): RunQueues {
  const announcements = plays.map((play, index) => ({
    key: `step ${index}`,
    text: 'Shower',
    dueAt: 0,
    playsFrom: 0,
    play,
  }));
  return new Map([['morning', { openedAt: 0, pause: null, pastPauses: [], announcements }]]);
}
