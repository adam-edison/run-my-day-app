import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Music from 'lucide-react-native/icons/music';
import { Pressable, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { toTrackCountText } from '../music-library.messages';

export function MusicLibraryLink() {
  const styles = useStyles();
  const { mutedForeground } = useThemeColors();
  const { phase, summary } = useMusicLibrary().state;
  const isLoaded = phase !== 'closed' && phase !== 'loading' && phase !== 'loadFailed';
  const iconProps = { size: 16, color: mutedForeground, strokeWidth: iconStrokeWidth };

  return (
    <Link href="/settings/music-library" asChild>
      <Pressable>
        <View style={styles.row}>
          <Music {...iconProps} aria-hidden />
          <ThemedText style={styles.name}>Music library</ThemedText>
          <ThemedText variant="muted" style={styles.count}>
            {isLoaded ? toTrackCountText(summary.trackCount) : ''}
          </ThemedText>
          <ChevronRight {...iconProps} aria-hidden />
        </View>
      </Pressable>
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: rowMinHeight,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold },
  count: { fontSize: fontSize.label },
}));
