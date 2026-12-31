import { StyleSheet, View } from 'react-native';

import { PageLineTitle } from '../../layout/components/PageLineTitle.component';
import { PageSearchLine } from '../../layout/components/PageSearchLine.component';
import { hiddenHeading } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { BlocksLineProps } from '../block.domain';
import { toBlockCountText, toFoundBlocksText } from '../block.messages';

export function BlocksLine({ foundCount, blockCount, search, onSearch }: BlocksLineProps) {
  return (
    <>
      <PageSearchLine label="Search blocks" search={search} onSearch={onSearch}>
        <View
          role="heading"
          aria-level={2}
          aria-label={toBlockCountText(blockCount)}
          style={styles.heading}
        >
          <PageLineTitle name="Blocks" count={blockCount} />
        </View>
      </PageSearchLine>
      <ThemedText aria-live="polite" style={hiddenHeading}>
        {search === '' ? '' : toFoundBlocksText(foundCount, blockCount)}
      </ThemedText>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
