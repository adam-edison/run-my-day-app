import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { TaskViewRowProps } from '../task-view.domain';

export function TaskViewRow({ name, icon: Icon, count, isChosen, onPress }: TaskViewRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={name}
      aria-pressed={isChosen}
      style={[styles.row, isChosen && styles.chosenRow]}
      onPress={onPress}
    >
      {Icon !== undefined && (
        <Icon size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      )}
      <Text numberOfLines={1} style={[styles.name, isChosen && styles.chosenName]}>
        {name}
      </Text>
      <Text style={styles.count}>{count}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.row,
  },
  chosenRow: { backgroundColor: colors.accent },
  name: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  chosenName: { fontFamily: fontFamily.semibold },
  count: { color: colors.mutedForeground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
}));
