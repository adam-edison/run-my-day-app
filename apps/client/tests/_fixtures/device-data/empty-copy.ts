import type { ServerCopy } from '../../../src/device-data/device-data.domain';

export const emptyCopy: Omit<ServerCopy, 'loadedAt'> = {
  tasks: [],
  routines: [],
  taskViews: [],
  playlists: [],
  blocks: [],
  playedTracks: [],
  labels: [],
  ownSounds: [],
  lastTaskRuns: [],
  history: [],
  announcementSettings: { announcesFreeTime: true },
  defaultSound: { sound: 'correct' },
};
