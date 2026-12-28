import { useMusicPlayer } from '../hooks/use-music-player.hook';
import { PlayingMusicBar } from './PlayingMusicBar.component';

export function MusicBar() {
  const { state, send } = useMusicPlayer();
  const { current } = state;
  return current === null ? null : <PlayingMusicBar current={current} state={state} send={send} />;
}
