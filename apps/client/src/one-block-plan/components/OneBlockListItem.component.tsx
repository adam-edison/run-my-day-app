import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { oneBlockItemHeight } from '../one-block-items.helpers';
import type { OneBlockItem } from '../one-block-plan.domain';
import { NO_SECTIONS_TEXT } from '../one-block-plan.messages';
import { OneBlockHeading } from './OneBlockHeading.component';
import { PlannedRowLink } from './PlannedRowLink.component';

export function OneBlockListItem({ item }: { item: OneBlockItem }) {
  const styles = useStyles();

  if (item.type === 'heading') {
    return <OneBlockHeading section={item.section} />;
  }

  return (
    <View role="listitem" style={styles.item}>
      {item.type === 'row' ? (
        <PlannedRowLink row={item.row} />
      ) : (
        <ThemedText variant="muted" style={styles.noSections}>
          {NO_SECTIONS_TEXT}
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: { justifyContent: 'center', height: oneBlockItemHeight, backgroundColor: colors.card },
  noSections: { paddingHorizontal: cardPadding },
}));
