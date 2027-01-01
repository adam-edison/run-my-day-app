import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { planViewTaskHeight } from '../plan-view-items.helpers';
import type { PlanViewTaskItemProps } from '../plan-view.domain';

export function PlanViewTaskItem({ row, isNow }: PlanViewTaskItemProps) {
  const styles = useStyles();
  const { title, timeText } = row;

  return (
    <View
      role="listitem"
      aria-label={`${title}, ${timeText}`}
      style={[styles.item, isNow && styles.nowItem]}
    >
      <ThemedText numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
        {timeText}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: planViewTaskHeight,
    paddingLeft: 67,
    paddingRight: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  nowItem: { backgroundColor: colors.now },
  title: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 18 },
  time: { flexShrink: 0, fontSize: 13.5, lineHeight: 18 },
}));
