import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { MenuItemProps } from '../layout.domain';

export function MenuItem({ label, isBusy = false, onPress }: MenuItemProps) {
  const styles = useStyles();

  return (
    <Pressable
      role="menuitem"
      aria-busy={isBusy}
      disabled={isBusy}
      style={styles.item}
      onPress={onPress}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  item: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.row },
  label: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
}));
