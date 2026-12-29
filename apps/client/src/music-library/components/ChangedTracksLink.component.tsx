import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ListMusic from 'lucide-react-native/icons/list-music';
import { Pressable } from 'react-native';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import { useChangedTracks } from '../hooks/use-changed-tracks.hook';
import { toChangedCountText } from '../music-library.messages';

export function ChangedTracksLink() {
  const { mutedForeground } = useThemeColors();
  const { changedTracks } = useChangedTracks();

  if (changedTracks.length === 0) {
    return null;
  }

  return (
    <Link href="/settings/changed-tracks" asChild>
      <Pressable>
        <IconSettingRow icon={ListMusic} label={toChangedCountText(changedTracks.length)}>
          <ChevronRight
            size={16}
            color={mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </IconSettingRow>
      </Pressable>
    </Link>
  );
}
