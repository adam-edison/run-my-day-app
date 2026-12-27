import { toPlaylistTrackTitle, toTrackLengthText } from '@run-my-day/core/playlist';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { TrackTextProps } from '../playlist.domain';
import { toTrackDetailText } from '../playlist.messages';

export function TrackText({ track }: TrackTextProps) {
  const styles = useStyles();

  return (
    <>
      <View style={styles.texts}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {toPlaylistTrackTitle(track)}
        </ThemedText>
        <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
          {toTrackDetailText(track)}
        </ThemedText>
      </View>
      <ThemedText variant="muted" style={styles.length}>
        {toTrackLengthText(track.lengthInSeconds)}
      </ThemedText>
    </>
  );
}

const useStyles = themedStyles(() => ({
  texts: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  detail: { fontSize: 13.5, lineHeight: 18 },
  length: { flexShrink: 0, fontSize: 13.5, fontVariant: ['tabular-nums'] },
}));
