import { formatEstimate } from '@run-my-day/core/task';
import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import Check from 'lucide-react-native/icons/check';
import IterationCw from 'lucide-react-native/icons/iteration-cw';
import { View } from 'react-native';

import { OutlineKindIcon } from '../../outline/components/OutlineKindIcon.component';
import { outlineKindLabels } from '../../outline/outline.messages';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { RunOutlineRowProps } from '../routine-run.domain';

const ICON_SIZE = 16;
const ICON_SLOT_SIZE = 32;
const DEPTH_WIDTH = 16;
const CURRENT_ICON_STROKE_WIDTH = 2.5;

export function RunOutlineRow({ line, onLayoutTop }: RunOutlineRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const isCurrent = line.phase === 'current';
  const isDone = line.phase === 'done';

  return (
    <View
      role="listitem"
      aria-current={isCurrent ? 'step' : undefined}
      style={[
        styles.row,
        { paddingLeft: spacing.sm + line.depth * DEPTH_WIDTH },
        isCurrent && styles.currentRow,
      ]}
      onLayout={event => onLayoutTop?.(event.nativeEvent.layout.y)}
    >
      {line.phase === 'left' ? (
        <OutlineKindIcon kind={line.kind} isHere={false} />
      ) : (
        <View style={styles.icon}>
          {isDone ? (
            <Check
              size={ICON_SIZE}
              color={colors.mutedForeground}
              strokeWidth={iconStrokeWidth}
              aria-label="Done"
            />
          ) : (
            <ChartNoAxesColumn
              size={ICON_SIZE}
              color={colors.accentForeground}
              strokeWidth={CURRENT_ICON_STROKE_WIDTH}
              aria-hidden
            />
          )}
        </View>
      )}
      <View style={styles.nameLine}>
        <ThemedText
          variant={isDone ? 'muted' : 'label'}
          numberOfLines={2}
          style={[styles.name, isCurrent && styles.currentName]}
        >
          {line.name}
        </ThemedText>
        <ThemedText variant="muted" style={styles.kind}>
          {outlineKindLabels[line.kind]}
        </ThemedText>
      </View>
      {line.position !== null && (
        <View style={styles.position}>
          <IterationCw
            size={14}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
          <ThemedText variant="label" style={styles.caption}>
            {line.position}
          </ThemedText>
        </View>
      )}
      <ThemedText variant="muted" style={[styles.caption, isCurrent && styles.currentName]}>
        {formatEstimate(line.estimateSeconds)}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingVertical: spacing.xs,
    paddingRight: spacing.md,
    borderRadius: radius.row,
  },
  currentRow: { backgroundColor: colors.accent },
  currentName: { color: colors.accentForeground, fontFamily: fontFamily.semibold },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: ICON_SLOT_SIZE,
    height: ICON_SLOT_SIZE,
  },
  nameLine: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.sm,
  },
  name: { flexShrink: 1, minWidth: 0, maxWidth: '100%' },
  kind: {
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    fontSize: fontSize.iconLabel,
  },
  position: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  caption: { fontSize: fontSize.caption, fontVariant: ['tabular-nums'] },
}));
