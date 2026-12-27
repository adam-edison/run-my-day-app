import Music from 'lucide-react-native/icons/music';

import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import type { SettingsGroupProps } from '../../navigation/navigation.domain';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { toTrackCountText } from '../music-library.messages';

export function MusicLibraryLink({ index }: SettingsGroupProps) {
  const { state, isLoaded } = useMusicLibrary();
  const value = isLoaded ? toTrackCountText(state.summary.trackCount) : '';

  return (
    <SettingsLink
      index={index}
      href="/settings/music-library"
      icon={Music}
      name="Music library"
      value={value}
    />
  );
}
