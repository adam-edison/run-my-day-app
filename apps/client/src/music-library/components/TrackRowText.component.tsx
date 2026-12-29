import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { TrackRowTextProps } from '../music-library.domain';

export function TrackRowText({ track, queryText, isCurrent }: TrackRowTextProps) {
  const styles = useStyles();
  const { shownTitle, artist } = track;

  return (
    <View style={styles.texts}>
      <ThemedText numberOfLines={1} style={[styles.title, isCurrent && styles.currentTitle]}>
        {shownTitle}
      </ThemedText>
      {(artist !== null || queryText !== '') && (
        <View style={styles.details}>
          {artist !== null && (
            <ThemedText variant="muted" numberOfLines={1} style={styles.artist}>
              {artist}
            </ThemedText>
          )}
          {artist !== null && queryText !== '' && (
            <ThemedText variant="muted" aria-hidden style={styles.detail}>
              ·
            </ThemedText>
          )}
          {queryText !== '' && (
            <ThemedText
              variant="muted"
              numberOfLines={1}
              style={[styles.detail, artist !== null && styles.besideArtist]}
            >
              {queryText}
            </ThemedText>
          )}
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  texts: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  currentTitle: { color: colors.focus },
  details: { flexDirection: 'row', gap: 4 },
  artist: { flexShrink: 1, fontSize: 13.5, lineHeight: 18 },
  detail: { flexShrink: 0, maxWidth: '100%', fontSize: 13.5, lineHeight: 18 },
  besideArtist: { maxWidth: '75%' },
}));
