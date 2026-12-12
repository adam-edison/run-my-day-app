import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { DueLabelProps } from '../task.domain';

export function DueLabel({ task }: DueLabelProps) {
  const styles = useStyles();
  const { dueStatus, dueText } = task;

  if (dueStatus === null || dueText === null) {
    return null;
  }

  if (dueStatus !== 'overdue') {
    return (
      <ThemedText variant="muted" style={styles.text}>
        {dueText}
      </ThemedText>
    );
  }

  return (
    <View style={styles.group}>
      <View style={[styles.pill, styles.overduePill]}>
        <ThemedText style={[styles.pillText, styles.overdueText]}>overdue</ThemedText>
      </View>
      <ThemedText variant="muted" style={styles.text}>
        {dueText}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  group: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { fontSize: fontSize.caption },
  pill: {
    justifyContent: 'center',
    height: 26,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
  },
  pillText: { fontFamily: fontFamily.medium, fontSize: fontSize.caption },
  overduePill: { backgroundColor: colors.destructiveTint },
  overdueText: { color: colors.destructive },
}));
