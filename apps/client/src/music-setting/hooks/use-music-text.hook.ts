import { type StepMusic, toStepMusicText, toStepMusicValue } from '@run-my-day/core/run-music';

import { usePlaylists } from '../../playlist/hooks/use-playlists.hook';

export function useMusicText(music: StepMusic | undefined): string {
  const { playlists } = usePlaylists();
  const value = toStepMusicValue(music, playlists);
  return toStepMusicText(value) || 'Playlist';
}
