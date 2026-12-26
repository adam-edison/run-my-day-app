import { Modal, Pressable, StyleSheet } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import type { AnchoredModalProps } from '../layout.domain';

export function AnchoredModal({ isOpen, onDismiss, onClose, children }: AnchoredModalProps) {
  const styles = useStyles();
  const onRequestClose = useCloseRequest(isOpen, onClose);

  return (
    <Modal
      transparent
      visible={isOpen}
      animationType="none"
      onDismiss={onDismiss}
      onRequestClose={onRequestClose}
    >
      <Pressable aria-hidden style={styles.scrim} onPress={onClose} />
      {children}
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.menuScrim },
}));
