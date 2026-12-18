import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import type { PopoverProps } from '../layout.domain';

export function Popover({ isOpen, anchor, onClose, children }: PopoverProps) {
  const styles = useStyles();
  const onRequestClose = useCloseRequest(isOpen, onClose);

  return (
    <Modal transparent visible={isOpen} animationType="none" onRequestClose={onRequestClose}>
      <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={onClose} />
      <View role="tooltip" style={[styles.popover, anchor ?? styles.unmeasured]}>
        {children}
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  popover: {
    position: 'absolute',
    width: 248,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
  unmeasured: { opacity: 0 },
}));
