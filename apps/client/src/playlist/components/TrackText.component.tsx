import { toPlaylistTrackTitle, toTrackLengthText } from '@run-my-day/core/playlist';
import { View } from 'react-native';

import { MissingFileIcon } from '../../music-library/components/MissingFileIcon.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { TrackTextProps } from '../playlist.domain';
import { toTrackDetailText } from '../playlist.messages';

export function TrackText({ track, isCurrent = false, isMissing = false }: TrackTextProps) {
  const styles = useStyles();

  return (
    <>
      <View style={styles.texts}>
        <ThemedText
          numberOfLines={1}
          style={[styles.title, isCurrent && !isMissing && styles.currentTitle]}
        >
          {toPlaylistTrackTitle(track)}
        </ThemedText>
        <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
          {toTrackDetailText(track)}
        </ThemedText>
      </View>
      {isMissing && <MissingFileIcon />}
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
