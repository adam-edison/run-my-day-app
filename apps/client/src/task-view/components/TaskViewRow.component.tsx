import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { TaskViewRowProps } from '../task-view.domain';

export function TaskViewRow({ name, count, isChosen, onPress }: TaskViewRowProps) {
  const styles = useStyles();

  return (
    <Pressable
      role="button"
      aria-label={name}
      aria-pressed={isChosen}
      style={[styles.row, isChosen && styles.chosenRow]}
      onPress={onPress}
    >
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
