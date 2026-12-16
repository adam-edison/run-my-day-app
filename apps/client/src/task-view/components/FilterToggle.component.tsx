import ListFilter from 'lucide-react-native/icons/list-filter';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { FilterToggleProps } from '../task-view.domain';
import { toFilterCountLabel } from '../task-view.messages';

export function FilterToggle({ count, isOpen, onToggle }: FilterToggleProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={count === 0 ? 'Filter' : toFilterCountLabel(count)}
      aria-expanded={isOpen}
      style={[styles.button, isOpen && styles.open]}
      onPress={onToggle}
    >
      <ListFilter size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={styles.text}>Filter</Text>
      {count > 0 && <Text style={styles.count}>{count}</Text>}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    height: 36,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  open: { backgroundColor: colors.background },
  text: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  count: {
    minWidth: 20,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.pill,
    overflow: 'hidden',
    textAlign: 'center',
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
}));
