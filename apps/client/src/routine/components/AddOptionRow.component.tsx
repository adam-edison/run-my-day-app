import { toRoutineStepSummaryText } from '@run-my-day/core/routine';
import { toTaskSummaryText } from '@run-my-day/core/task';
import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  radius,
  rowMinHeight,
  spacing,
} from '../../theme/theme.domain';
import type { AddOption, AddOptionRowProps } from '../routine.domain';
import { toCreateTaskText } from '../routine.messages';
import { RoutineIcon } from './RoutineIcon.component';

const ICON_CIRCLE_SIZE = 32;

export function AddOptionRow({
  option,
  isHighlighted,
  isHoverShown,
  isDisabled,
  onPress,
}: AddOptionRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isHovered, setHovered] = useState(false);
  const { id, name, caption } = toAddOptionText(option);
  const label = 'create' in option ? name : `Add ${name}`;

  return (
    <Pressable
      role="option"
      nativeID={id}
      aria-label={label}
      aria-selected={isHighlighted}
      disabled={isDisabled}
      style={StyleSheet.flatten([
        styles.option,
        ((isHoverShown && isHovered) || isHighlighted) && styles.highlighted,
      ])}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={onPress}
    >
      {'create' in option && (
        <View style={styles.createIcon}>
          <Plus
            size={16}
            color={colors.accentForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </View>
      )}
      {'routine' in option && <RoutineIcon />}
      <View style={styles.optionText}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {name}
        </ThemedText>
        {caption !== null && (
          <ThemedText numberOfLines={1} variant="muted" style={styles.summary}>
            {caption}
          </ThemedText>
        )}
      </View>
    </Pressable>
  );
}

export function toAddOptionId(option: AddOption): string {
  return toAddOptionText(option).id;
}

function toAddOptionText(option: AddOption) {
  if ('create' in option) {
    return { id: 'create-task', name: toCreateTaskText(option.create), caption: null };
  }

  if ('task' in option) {
    const { id, title, steps } = option.task;
    return { id: `matching-task-${id}`, name: title, caption: toTaskSummaryText(steps) };
  }

  const { id, name, entries } = option.routine;
  const caption = `Routine · ${toRoutineStepSummaryText(entries)}`;
  return { id: `matching-routine-${id}`, name, caption };
}

const useStyles = themedStyles(colors => ({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: rowMinHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.row,
  },
  highlighted: { backgroundColor: colors.highlight },
  createIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  optionText: { flex: 1 },
  title: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
