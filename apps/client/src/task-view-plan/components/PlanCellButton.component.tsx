import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { PlanCellButtonProps } from '../task-view-plan.domain';

const lightestTint = 0.06;

const tintRange = 0.34;

export function PlanCellButton({ cell, onPress }: PlanCellButtonProps) {
  const styles = useStyles();
  const { name, label, timeText, timeTone, shareOfBusiest, isToday, isDisabled, isChosen } = cell;
  const opacity = shareOfBusiest === 0 ? 0 : lightestTint + tintRange * shareOfBusiest;

  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-pressed={isChosen}
      aria-current={isToday ? 'date' : undefined}
      disabled={isDisabled}
      style={[styles.cell, isDisabled && styles.disabledCell]}
      onPress={onPress}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.tint, { opacity }]} />
      <ThemedText variant="muted" numberOfLines={1} style={[styles.name, isToday && styles.today]}>
        {name}
      </ThemedText>
      <ThemedText numberOfLines={1} style={[styles.time, styles[`${timeTone}Time`]]}>
        {timeText}
      </ThemedText>
      {isChosen && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.outline]} />}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  cell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 4,
    height: 50,
    paddingTop: 5,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  disabledCell: { opacity: 0.4 },
  tint: { backgroundColor: colors.focus },
  name: { fontSize: 12, lineHeight: 16 },
  today: { color: colors.foreground, fontFamily: fontFamily.bold },
  time: {
    fontSize: 12.5,
    lineHeight: 16,
    letterSpacing: -0.2,
  },
  strongTime: { fontFamily: fontFamily.semibold },
  plainTime: { fontFamily: fontFamily.regular },
  overTime: { color: colors.destructive, fontFamily: fontFamily.semibold },
  outline: { borderWidth: 2, borderColor: colors.foreground },
}));
