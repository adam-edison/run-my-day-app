import { toTrackLengthText } from '@run-my-day/core/playlist';
import Plus from 'lucide-react-native/icons/plus';
import { Pressable, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { useRowHold } from '../../navigation/hooks/use-row-hold.hook';
import { holdableStyle } from '../../navigation/navigation.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { TrackRowProps } from '../music-library.domain';

export function TrackRow({ track, index, queryText, onOpen, onPickPlaylist }: TrackRowProps) {
  const styles = useStyles();
  const { shownTitle, artist, lengthInSeconds } = track;
  const holdProps = useRowHold(() => onOpen(track));

  return (
    <RowListItem index={index} style={styles.row}>
      <Pressable role="button" {...holdProps} style={styles.track} onPress={() => onOpen(track)}>
        <View style={styles.texts}>
          <ThemedText numberOfLines={1} style={styles.title}>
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
        <ThemedText variant="muted" style={styles.length}>
          {toTrackLengthText(lengthInSeconds)}
        </ThemedText>
      </Pressable>
      <IconButton
        label={`Add ${shownTitle} to a playlist`}
        icon={Plus}
        isInBar
        onPress={() => onPickPlaylist(track)}
      />
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: rowMinHeight,
    paddingRight: 2,
  },
  track: {
    ...holdableStyle,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 10,
    minWidth: 0,
  },
  texts: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  details: { flexDirection: 'row', gap: 4 },
  artist: { flexShrink: 1, fontSize: 13.5, lineHeight: 18 },
  detail: { flexShrink: 0, maxWidth: '100%', fontSize: 13.5, lineHeight: 18 },
  besideArtist: { maxWidth: '75%' },
  length: { flexShrink: 0, fontSize: 13.5, fontVariant: ['tabular-nums'] },
}));
