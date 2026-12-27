import { toTrackLengthText } from '@run-my-day/core/playlist';
import Plus from 'lucide-react-native/icons/plus';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { TrackRowProps } from '../music-library.domain';

export function TrackRow({ track, index, onPickPlaylist }: TrackRowProps) {
  const styles = useStyles();
  const { shownTitle, artist, lengthInSeconds } = track;

  return (
    <RowListItem index={index} style={styles.row}>
      <View style={styles.texts}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {shownTitle}
        </ThemedText>
        {artist !== null && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.artist}>
            {artist}
          </ThemedText>
        )}
      </View>
      <ThemedText variant="muted" style={styles.length}>
        {toTrackLengthText(lengthInSeconds)}
      </ThemedText>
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
  texts: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  artist: { fontSize: 13.5, lineHeight: 18 },
  length: { flexShrink: 0, fontSize: 13.5, fontVariant: ['tabular-nums'] },
}));
