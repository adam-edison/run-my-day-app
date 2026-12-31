import { toPlaylistTrackTitle, toTrackLengthText } from '@run-my-day/core/playlist';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { TrackTextProps } from '../playlist.domain';
import { toTrackDetailText } from '../playlist.messages';

export function TrackText({ track, isCurrent = false, isMissing = false }: TrackTextProps) {
  const styles = useStyles();
  const { destructive } = useThemeColors();

  return (
    <>
      <View style={styles.texts}>
        <ThemedText
          numberOfLines={1}
          variant={isMissing ? 'muted' : 'body'}
          style={[styles.title, isCurrent && !isMissing && styles.currentTitle]}
        >
          {toPlaylistTrackTitle(track)}
        </ThemedText>
        <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
          {toTrackDetailText(track)}
        </ThemedText>
      </View>
      {isMissing && (
        <View role="img" aria-label="File missing">
          <TriangleAlert size={16} color={destructive} strokeWidth={iconStrokeWidth} aria-hidden />
        </View>
      )}
      <ThemedText variant="muted" style={styles.length}>
        {toTrackLengthText(track.lengthInSeconds)}
      </ThemedText>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  texts: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  currentTitle: { color: colors.focus },
  detail: { fontSize: 13.5, lineHeight: 18 },
  length: { flexShrink: 0, fontSize: 13.5, fontVariant: ['tabular-nums'] },
}));
