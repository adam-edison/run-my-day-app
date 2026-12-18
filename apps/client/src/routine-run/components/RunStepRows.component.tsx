import { formatEstimate } from '@run-my-day/core/task';
import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { RunStepRowsProps } from '../routine-run.domain';

const ICON_SIZE = 16;
const CURRENT_ICON_STROKE_WIDTH = 2.5;

export function RunStepRows({ steps, currentIndex, onCurrentRowLayout }: RunStepRowsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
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
            onLayout={
              isCurrent ? event => onCurrentRowLayout?.(event.nativeEvent.layout.y) : undefined
            }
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
              {isCurrent && (
                <ChartNoAxesColumn
                  size={ICON_SIZE}
                  color={colors.accentForeground}
                  strokeWidth={CURRENT_ICON_STROKE_WIDTH}
                  aria-hidden
                />
              )}
            </View>
            <View style={styles.names}>
              <ThemedText
                variant={isDone ? 'muted' : 'label'}
                numberOfLines={2}
                style={isCurrent && styles.currentName}
              >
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
  );
}

const useStyles = themedStyles(colors => ({
  list: { gap: spacing.xxs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.row,
  },
  currentRow: { backgroundColor: colors.accent },
  currentName: { color: colors.accentForeground, fontFamily: fontFamily.semibold },
  icon: { width: ICON_SIZE, alignItems: 'center' },
  names: { flex: 1, minWidth: 0 },
  caption: { fontSize: fontSize.caption },
}));
