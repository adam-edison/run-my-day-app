import { router } from 'expo-router';
import User from 'lucide-react-native/icons/user';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { SignOutButton } from '../../authentication/components/SignOutButton.component';
import { useUserName } from '../../authentication/hooks/use-user-name.hook';
import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';

export function AccountMenu() {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);
  const initial = useUserName().slice(0, 1).toUpperCase();

  return (
    <>
      <Pressable
        role="button"
        aria-label="Account"
        style={styles.avatar}
        onPress={() => setIsOpen(true)}
      >
        {initial === '' ? (
          <User
            size={18}
            color={colors.accentForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        ) : (
          <Text style={styles.initial}>{initial}</Text>
        )}
      </Pressable>
      <Dialog title="Account" isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <Button
          title="Settings"
          onPress={() => {
            setIsOpen(false);
            router.navigate('/settings');
          }}
        />
        <SignOutButton />
        <Button title="Close" onPress={() => setIsOpen(false)} />
      </Dialog>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  initial: {
    color: colors.accentForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.button,
  },
}));
