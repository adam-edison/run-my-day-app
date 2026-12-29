import { View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { OverduePill } from '../../task/components/OverduePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { cardPadding } from '../../layout/layout.domain';
import { planRowHeight } from '../plan-items.helpers';
import type { PlanTaskItemProps } from '../task-view-plan.domain';
import { toPlanRowLabel } from '../task-view-plan.messages';

export function PlanTaskItem({ row, index }: PlanTaskItemProps) {
  const styles = useStyles();
  const isStriped = index % 2 === 1;

  return (
    <View role="listitem" style={[styles.item, isStriped && styles.stripedItem]}>
      <RowLink
        pathname="/tasks/[id]"
        id={row.id}
        label={toPlanRowLabel(row)}
        isDisabled={false}
        style={styles.link}
      >
        <ThemedText numberOfLines={2} style={styles.title}>
          {row.title}
        </ThemedText>
        {row.isOverdue ? (
          <OverduePill text={row.detail} />
        ) : (
          <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
            {row.detail}
          </ThemedText>
        )}
      </RowLink>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: {
    height: planRowHeight,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedItem: { backgroundColor: colors.stripe },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: cardPadding,
  },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, lineHeight: 20 },
  detail: { flexShrink: 0, fontSize: 13.5, lineHeight: 18 },
}));
