import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, rowMinHeight } from '../../theme/theme.domain';
import { toTrackDetailText } from '../library.messages';
import type { TrackRowProps } from '../music-library.domain';

export function TrackRow({ track, index }: TrackRowProps) {
  const styles = useStyles();

  return (
    <RowListItem index={index} style={styles.row}>
      <ThemedText numberOfLines={1} style={styles.title}>
        {track.shownTitle}
      </ThemedText>
      <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
        {toTrackDetailText(track)}
      </ThemedText>
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  row: { height: rowMinHeight, justifyContent: 'center' },
  title: { fontFamily: fontFamily.medium, lineHeight: 20 },
  detail: { fontSize: fontSize.caption, lineHeight: 17 },
}));
