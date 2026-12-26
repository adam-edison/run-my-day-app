import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { TrackRowProps } from '../music-library.domain';

export function TrackRow({ track, index }: TrackRowProps) {
  const styles = useStyles();

  return (
    <RowListItem index={index} style={styles.row}>
      <ThemedText numberOfLines={1} style={styles.title}>
        {track.shownTitle}
      </ThemedText>
      {track.artist !== null && (
        <ThemedText variant="muted" numberOfLines={1} style={styles.artist}>
          {track.artist}
        </ThemedText>
      )}
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  row: { height: rowMinHeight, justifyContent: 'center' },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  artist: { fontSize: 13.5, lineHeight: 18 },
}));
