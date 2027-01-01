import { View } from 'react-native';

import { OverText } from '../../block/components/OverText.component';
import { cardPadding } from '../../layout/layout.domain';
import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { PlanViewBlockItemProps } from '../plan-view.domain';
import { toPlanViewBlockLabel } from '../plan-view.messages';

export function PlanViewBlockItem({ block, isStriped }: PlanViewBlockItemProps) {
  const styles = useStyles();
  const { blockId, time, name, workText, overMinutes, isNow } = block;

  return (
    <View
      role="listitem"
      style={[styles.item, isStriped && styles.stripedItem, isNow && styles.nowItem]}
    >
      <RowLink
        pathname="/blocks/[id]"
        id={blockId}
        label={toPlanViewBlockLabel(block)}
        isDisabled={false}
        style={styles.link}
      >
        <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
          {time}
        </ThemedText>
        <ThemedText numberOfLines={2} style={styles.name}>
          {name}
        </ThemedText>
        {overMinutes > 0 ? (
          <OverText minutes={overMinutes} />
        ) : (
          <ThemedText variant="muted" numberOfLines={1} style={styles.work}>
            {workText}
          </ThemedText>
        )}
      </RowLink>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: {
    height: rowMinHeight,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedItem: { backgroundColor: colors.stripe },
  nowItem: { backgroundColor: colors.now },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: cardPadding,
  },
  time: { width: 42, fontSize: 14, lineHeight: 18, fontVariant: ['tabular-nums'] },
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
    overflowWrap: 'anywhere',
  },
  work: { flexShrink: 0, fontSize: 13.5, lineHeight: 18 },
}));
