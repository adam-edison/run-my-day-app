import type { StepMusic } from '@run-my-day/core/run-music';

import { usePlaylists } from '../../playlist/hooks/use-playlists.hook';
import { toMusicText } from '../music-setting.messages';

export function useMusicText(music: StepMusic | undefined): string {
  const { playlists } = usePlaylists();
  return toMusicText(music, playlists);
}
