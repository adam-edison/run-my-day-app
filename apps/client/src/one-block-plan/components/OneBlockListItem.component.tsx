import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { NoPlanTasks } from '../../task-view-plan/components/NoPlanTasks.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { toOneBlockItemHeight } from '../one-block-items.helpers';
import type { OneBlockItem } from '../one-block-plan.domain';
import { OneBlockDayItem } from './OneBlockDayItem.component';
import { PlannedRowLink } from './PlannedRowLink.component';
import { StartLine } from './StartLine.component';

export function OneBlockListItem({ item }: { item: OneBlockItem }) {
  const styles = useStyles();

  if (item.type === 'day') {
    return <OneBlockDayItem day={item.day} />;
  }

  if (item.type === 'heading') {
    return <PageListHeader label={item.label} />;
  }

  if (item.type === 'noStart') {
    return <NoPlanTasks text={item.text} />;
  }

  const height = toOneBlockItemHeight(item);
  return (
    <View role="listitem" style={[styles.item, item.isStriped && styles.stripedItem, { height }]}>
      {item.type === 'start' ? (
        <StartLine start={item.start} style={styles.line} />
      ) : (
        <PlannedRowLink row={item.row} style={styles.line} titleStyle={styles.title} />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: { borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  stripedItem: { backgroundColor: colors.stripe },
  line: { flex: 1, paddingHorizontal: cardPadding },
  title: { lineHeight: 20 },
}));
