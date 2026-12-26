import Music from 'lucide-react-native/icons/music';

import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { toTrackCountText } from '../music-library.messages';

export function MusicLibraryLink() {
  const { state, isLoaded } = useMusicLibrary();
  const trackCount = isLoaded ? toTrackCountText(state.summary.trackCount) : '';
  return (
    <SettingsLink
      href="/settings/music-library"
      icon={Music}
      name="Music library"
      value={trackCount}
    />
  );
}
