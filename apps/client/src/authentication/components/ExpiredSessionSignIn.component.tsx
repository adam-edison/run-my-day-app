import type { SignInEffects } from '@run-my-day/core/authentication';
import { Modal, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { SignInForm } from './SignInForm.component';

const STAY_ON_THE_OPEN_SCREEN: SignInEffects = { afterSignIn: () => undefined };

export function ExpiredSessionSignIn() {
  const styles = useStyles();

  return (
    <Modal visible animationType="none">
      <View style={styles.screen}>
        <SignInForm effects={STAY_ON_THE_OPEN_SCREEN} />
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1, backgroundColor: colors.background },
}));
