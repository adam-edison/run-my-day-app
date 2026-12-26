import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize } from '../../theme/theme.domain';
import { toPageRangeText } from '../library.messages';
import type { TrackPagerProps } from '../music-library.domain';
import { MusicLibraryButton } from './MusicLibraryButton.component';
import { TracksPerPageMenu } from './TracksPerPageMenu.component';

export function TrackPager({ page, foundCount, onChoosePage }: TrackPagerProps) {
  const { pageNumber, pageCount } = page;

  return (
    <View role="group" aria-label="Track pages" style={styles.pager}>
      <MusicLibraryButton
        title="Previous"
        variant="secondary"
        isSmall
        isDisabled={pageNumber === 1}
        onPress={() => onChoosePage(pageNumber - 1)}
      />
      <ThemedText variant="muted" style={styles.range}>
        {toPageRangeText(page, foundCount)}
      </ThemedText>
      <TracksPerPageMenu />
      <MusicLibraryButton
        title="Next"
        variant="secondary"
        isSmall
        isDisabled={pageNumber === pageCount}
        onPress={() => onChoosePage(pageNumber + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pager: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  range: { flexGrow: 1, textAlign: 'center', fontSize: fontSize.caption },
});
