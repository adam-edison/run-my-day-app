import { formatEstimate } from '@run-my-day/core/task';
import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';

import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { RunStepListProps } from '../routine-run.domain';

const ICON_SIZE = 16;

export function RunStepList({ routineName, steps, currentIndex }: RunStepListProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Card style={styles.card}>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        {routineName}
      </ThemedText>
      <View role="list" aria-label="Steps in this run" style={styles.list}>
        {steps.map((step, index) => {
          const isDone = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isTaskNamed = step.taskTitle !== step.stepTitle;
          return (
            <View
              key={step.stepId}
              role="listitem"
              aria-current={isCurrent ? 'step' : undefined}
              style={[styles.row, isCurrent && styles.currentRow]}
            >
              <View style={styles.icon}>
                {isDone && (
                  <Check
                    size={ICON_SIZE}
                    color={colors.mutedForeground}
                    strokeWidth={iconStrokeWidth}
                    aria-label="Done"
                  />
                )}
              </View>
              <View style={styles.names}>
                <ThemedText variant={isDone ? 'muted' : 'label'} numberOfLines={2}>
                  {step.stepTitle}
                </ThemedText>
                {isTaskNamed && (
                  <ThemedText variant="muted" numberOfLines={1} style={styles.caption}>
                    {step.taskTitle}
                  </ThemedText>
                )}
              </View>
              <ThemedText variant="muted" style={styles.caption}>
                {formatEstimate(step.estimateSeconds)}
              </ThemedText>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const useStyles = themedStyles(colors => ({
  card: { width: 340, gap: spacing.md },
  list: { gap: spacing.xxs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.row,
  },
  currentRow: { backgroundColor: colors.accent },
  icon: { width: ICON_SIZE, alignItems: 'center' },
  names: { flex: 1, minWidth: 0 },
  caption: { fontSize: fontSize.caption },
}));
