import { router } from 'expo-router';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import User from 'lucide-react-native/icons/user';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { SignOutButton } from '../../authentication/components/SignOutButton.component';
import { useUserName } from '../../authentication/hooks/use-user-name.hook';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { useMenuAnchor } from '../hooks/use-menu-anchor.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';

export function AccountMenu() {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const initial = useUserName().slice(0, 1).toUpperCase();
  const isOpen = menu.anchor !== null;

  return (
    <>
      <Pressable
        role="button"
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        style={styles.button}
        onPress={menu.open}
      >
        <View style={styles.avatar}>
          {initial === '' ? (
            <User
              size={16}
              color={colors.accentForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          ) : (
            <Text style={styles.initial}>{initial}</Text>
          )}
        </View>
        <ChevronDown
          size={15}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <Modal transparent visible={isOpen} animationType="none" onRequestClose={menu.close}>
        <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={menu.close} />
        <View role="menu" aria-label="Account" style={[styles.menu, menu.anchor ?? undefined]}>
          <MenuItem
            label="Settings"
            onPress={() => {
              menu.close();
              router.navigate('/settings');
            }}
          />
          <SignOutButton />
        </View>
      </Modal>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingLeft: 6,
    paddingRight: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  initial: {
    color: colors.accentForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
  },
  menu: {
    position: 'absolute',
    minWidth: 180,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
}));
