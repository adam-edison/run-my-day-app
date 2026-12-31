import type { MusicLibraryActor } from '@run-my-day/core/music-library-screen';
import { useEffect } from 'react';
import { AppState } from 'react-native';

export function useScanPause(actor: MusicLibraryActor): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', appState =>
      actor.send({ type: appState === 'active' ? 'pageShown' : 'pageHidden' })
    );
    return () => subscription.remove();
  }, [actor]);
}
