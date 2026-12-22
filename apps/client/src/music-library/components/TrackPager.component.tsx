import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize, spacing } from '../../theme/theme.domain';
import { toPageRangeText } from '../library.messages';
import type { TrackPagerProps } from '../music-library.domain';
import { TracksPerPageMenu } from './TracksPerPageMenu.component';

export function TrackPager({ page, foundCount, onChoosePage }: TrackPagerProps) {
  const { pageNumber, pageCount } = page;

  return (
    <View role="group" aria-label="Track pages" style={styles.pager}>
      <View style={styles.row}>
        <ThemedText variant="muted" style={styles.range}>
          {toPageRangeText(page, foundCount)}
        </ThemedText>
        <TracksPerPageMenu unit=" per page" />
      </View>
      <View style={styles.row}>
        <Button
          title="Previous"
          disabled={pageNumber === 1}
          onPress={() => onChoosePage(pageNumber - 1)}
        />
        <Button
          title="Next"
          disabled={pageNumber === pageCount}
          onPress={() => onChoosePage(pageNumber + 1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pager: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  range: { fontSize: fontSize.caption },
});
