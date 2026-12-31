import { useLoweredMusic } from '../hooks/use-lowered-music.hook';
import { useMusicPlayerActor } from '../hooks/use-music-player-actor.hook';
import { useRunMusic } from '../hooks/use-run-music.hook';
import { MusicPlayerContext } from '../music-player.context';
import type { MusicPlayerProviderProps } from '../music-player.domain';

export function MusicPlayerProvider({ isShown, children }: MusicPlayerProviderProps) {
  const actor = useMusicPlayerActor(isShown);
  useLoweredMusic();
  useRunMusic(actor);
  return <MusicPlayerContext value={actor}>{children}</MusicPlayerContext>;
}
