import { router } from 'expo-router';
import User from 'lucide-react-native/icons/user';
import { Pressable, Text } from 'react-native';

import { useSignOut } from '../../authentication/hooks/use-sign-out.hook';
import { useUserName } from '../../authentication/hooks/use-user-name.hook';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';

export function AccountMenu() {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const signOut = useSignOut();
  const initial = useUserName().slice(0, 1).toUpperCase();

  return (
    <>
      <Pressable
        role="button"
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        hitSlop={6}
        style={styles.button}
        onPress={menu.open}
      >
        {initial === '' ? (
          <User size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
        ) : (
          <Text style={styles.initial}>{initial}</Text>
        )}
      </Pressable>
      <Menu
        label="Account"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={<FormErrorMessage message={signOut.errorMessage} />}
        onClose={menu.close}
      >
        <MenuItem
          label="Settings"
          onPress={() => {
            menu.close();
            router.navigate('/settings');
          }}
        />
        <MenuItem
          label={signOut.isSending ? 'Signing out...' : 'Sign out'}
          isBusy={signOut.isSending}
          onPress={signOut.submit}
        />
      </Menu>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  initial: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
  },
}));
