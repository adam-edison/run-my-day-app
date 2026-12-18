import { useContext } from 'react';
import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import { ChosenMenuItemContext } from '../chosen-menu-item.context';
import type { MenuItemProps } from '../layout.domain';

export function MenuItem({
  label,
  spokenLabel,
  leading,
  isBusy = false,
  isDisabled = false,
  isChosen = false,
  onPress,
}: MenuItemProps) {
  const styles = useStyles();
  const chosenItemRef = useContext(ChosenMenuItemContext);

  return (
    <Pressable
      ref={isChosen ? chosenItemRef : undefined}
      role="menuitem"
      aria-label={spokenLabel ?? label}
      aria-busy={isBusy}
      disabled={isBusy || isDisabled}
      style={[styles.item, isChosen && styles.chosenItem, isDisabled && styles.disabled]}
      onPress={onPress}
    >
      {leading}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.row,
  },
  chosenItem: { backgroundColor: colors.accent },
  disabled: { opacity: 0.5 },
  label: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
}));
