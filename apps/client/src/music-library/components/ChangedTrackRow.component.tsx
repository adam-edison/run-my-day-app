import { StyleSheet, View } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { ChangedTrackRowProps } from '../music-library.domain';
import { DETAIL_LABELS } from '../music-library.messages';

export function ChangedTrackRow({ track, index }: ChangedTrackRowProps) {
  const { title, playlistNames, changes } = track;

  return (
    <RowListItem index={index} style={styles.row}>
      <View style={styles.heading}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <ThemedText variant="muted" style={styles.playlists}>
          {`In ${playlistNames.join(', ')}`}
        </ThemedText>
      </View>
      {changes.map(({ detail, before, after }) => (
        <View key={detail} style={styles.change}>
          <ThemedText variant="muted" style={[styles.text, styles.label]}>
            {DETAIL_LABELS[detail]}
          </ThemedText>
          <View style={styles.values}>
            <ThemedText variant="muted" style={styles.text}>
              {before ?? 'None'}
            </ThemedText>
            <ThemedText style={styles.text}>{after ?? 'None'}</ThemedText>
          </View>
        </View>
      ))}
    </RowListItem>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 9 },
  heading: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, lineHeight: 20 },
  playlists: { flexShrink: 1, maxWidth: '50%', fontSize: fontSize.label, textAlign: 'right' },
  change: { flexDirection: 'row', gap: 8, marginTop: 4 },
  label: { flexShrink: 0, width: 74 },
  values: { flex: 1, minWidth: 0 },
  text: { fontSize: 14, lineHeight: 19 },
});
