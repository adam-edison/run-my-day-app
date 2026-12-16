import { toRoutineStepSummaryText } from '@run-my-day/core/routine';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { IncludedRoutineRowProps } from '../routine.domain';
import { RoutineIcon } from './RoutineIcon.component';

export function IncludedRoutineRow({ routine, leading }: IncludedRoutineRowProps) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      {leading}
      <View style={styles.content}>
        <RoutineIcon />
        <View style={styles.details}>
          <ThemedText style={styles.name}>{routine.name}</ThemedText>
          <ThemedText variant="muted" style={styles.caption}>
            {`Included routine · ${toRoutineStepSummaryText(routine.entries)}`}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: rowMinHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingRight: spacing.lg,
  },
  details: { flex: 1 },
  name: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  caption: { fontSize: fontSize.caption },
}));
