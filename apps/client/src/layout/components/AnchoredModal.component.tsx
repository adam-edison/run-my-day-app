import { Modal, Pressable, StyleSheet } from 'react-native';

import { useCloseRequest } from '../hooks/use-close-request.hook';
import type { AnchoredModalProps } from '../layout.domain';

export function AnchoredModal({ isOpen, onClose, children }: AnchoredModalProps) {
  const onRequestClose = useCloseRequest(isOpen, onClose);

  return (
    <Modal transparent visible={isOpen} animationType="none" onRequestClose={onRequestClose}>
      <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={onClose} />
      {children}
    </Modal>
  );
}
