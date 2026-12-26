import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import type { PanelToggleProps } from '../list-query.domain';

export function PanelToggle({
  label,
  accessibleLabel,
  icon,
  count,
  isOpen,
  onToggle,
}: PanelToggleProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';

  return (
    <Pressable
      role="button"
      aria-label={accessibleLabel}
      aria-expanded={isOpen}
      style={[styles.button, isOpen && styles.open]}
      onPress={onToggle}
    >
      {icon}
      {!isPhone && <Text style={styles.text}>{label}</Text>}
      {count > 0 && <Text style={styles.count}>{count}</Text>}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 44,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  open: { backgroundColor: colors.background },
  text: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  count: {
    minWidth: 20,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.base,
    overflow: 'hidden',
    textAlign: 'center',
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
}));
