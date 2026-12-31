import { View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { cardPadding } from '../../layout/layout.domain';
import { toPlanTaskHeight } from '../plan-items.helpers';
import type { PlanTaskItemProps } from '../task-view-plan.domain';
import { toPlanRowLabel } from '../task-view-plan.messages';

export function PlanTaskItem({ row, index }: PlanTaskItemProps) {
  const styles = useStyles();
  const isStriped = index % 2 === 1;
  const height = toPlanTaskHeight(row);

  return (
    <View role="listitem" style={[styles.item, isStriped && styles.stripedItem, { height }]}>
      <RowLink
        pathname="/tasks/[id]"
        id={row.id}
        label={toPlanRowLabel(row)}
        isDisabled={false}
        style={styles.link}
      >
        <View style={styles.name}>
          <ThemedText numberOfLines={2} style={styles.title}>
            {row.title}
          </ThemedText>
          {row.timesText !== null && (
            <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
              {row.timesText}
            </ThemedText>
          )}
        </View>
        <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
          {row.detail}
        </ThemedText>
      </RowLink>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: {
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
  name: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  detail: { flexShrink: 0, fontSize: 13.5, lineHeight: 18 },
}));
