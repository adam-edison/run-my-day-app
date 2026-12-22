import { useMusicLibraryActor } from '../hooks/use-music-library-actor.hook';
import { MusicLibraryContext } from '../music-library.context';
import type { MusicLibraryProviderProps } from '../music-library.domain';
import { TracksPerPageProvider } from './TracksPerPageProvider.component';

export function MusicLibraryProvider({ isShown, children }: MusicLibraryProviderProps) {
  const actor = useMusicLibraryActor(isShown);
  return (
    <MusicLibraryContext value={actor}>
      <TracksPerPageProvider>{children}</TracksPerPageProvider>
    </MusicLibraryContext>
  );
}
