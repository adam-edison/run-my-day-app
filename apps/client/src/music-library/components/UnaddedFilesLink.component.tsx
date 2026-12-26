import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { Pressable } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import { toUnaddedCountText } from '../music-library.messages';
import { MusicSettingRow } from './MusicSettingRow.component';

export function UnaddedFilesLink({ fileCount }: { fileCount: number }) {
  const { mutedForeground } = useThemeColors();

  return (
    <Link href="/settings/files-not-added" asChild>
      <Pressable>
        <MusicSettingRow icon={TriangleAlert} label={toUnaddedCountText(fileCount)}>
          <ChevronRight
            size={16}
            color={mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </MusicSettingRow>
      </Pressable>
    </Link>
  );
}
