import Music from 'lucide-react-native/icons/music';

import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import type { SettingsGroupProps } from '../../navigation/navigation.domain';
import { useLoadedSummary } from '../hooks/use-loaded-summary.hook';
import { toTrackCountText } from '../music-library.messages';

export function MusicLibraryLink({ index }: SettingsGroupProps) {
  const summary = useLoadedSummary();
  const value = summary === null ? '' : toTrackCountText(summary.trackCount);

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
