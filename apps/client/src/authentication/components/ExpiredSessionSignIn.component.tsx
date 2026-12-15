import type { SignInEffects } from '@run-my-day/core/authentication';
import { useState } from 'react';
import { Modal, View } from 'react-native';

import { useAppClients } from '../../app.context';
import { themedStyles } from '../../theme/themed-styles.hook';
import { SignInForm } from './SignInForm.component';

export function ExpiredSessionSignIn() {
  const styles = useStyles();
  const { rememberedSignIn } = useAppClients();
  const [effects] = useState<SignInEffects>(() => ({ afterSignIn: () => rememberedSignIn.save() }));

  return (
    <Modal visible animationType="none">
      <View style={styles.screen}>
        <SignInForm effects={effects} />
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1, backgroundColor: colors.background },
}));
