import { waitFor } from '@testing-library/react-native';

import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { CurrentTasksRoutineApiFake } from '../../_fakes/routine/current-tasks-routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { toTestPlaylist, toTestTrack } from '../playlist/device-playlist';
import { toRunTask } from '../routine-run/timed-run';
import { toRoutine } from '../routine/routine-editor';
import { openMusic } from './open-music';

const longSounds = ['first', 'second', 'third', 'fourth'].map(id => ({
  id,
  type: 'builtInSound' as const,
  name: 'success' as const,
}));

export async function openMusicRun(settings: {
  announcementMusic?: 'lower' | 'pause';
  loweredMusicPercent?: number;
  rewindsMusic?: boolean;
}) {
  const step = { title: 'Make bed', estimateSeconds: 300, startSounds: longSounds };
  const makeBed = toRunTask('Make bed', [step]);
  const taskApi = new TaskApiFake([makeBed]);
  const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Second Cup')]);
  const music = { type: 'playlist' as const, playlistId: kitchen.id };
  const morning = { ...toRoutine('morning', 'Morning routine', [makeBed]), music, ...settings };
  const opened = await openMusic('/routines/morning/run', {
    titles: ['Second Cup'],
    taskApi,
    routineApi: new CurrentTasksRoutineApiFake([morning], taskApi),
    playlistApi: new PlaylistApiFake([kitchen]),
  });
  await waitFor(() => expect(opened.musicSound.startedPaths).toEqual(['second-cup.mp3']));
  return opened;
}
