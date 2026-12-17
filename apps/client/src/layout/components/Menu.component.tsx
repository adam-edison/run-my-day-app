import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { ChosenMenuItemContext } from '../chosen-menu-item.context';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import { useMenuFocus } from '../hooks/use-menu-focus.hook';
import type { MenuProps } from '../layout.domain';

export function Menu({ label, isOpen, anchor, footer, onClose, children }: MenuProps) {
  const styles = useStyles();
  const onRequestClose = useCloseRequest(isOpen, onClose);
  const { menuRef, chosenItemRef } = useMenuFocus(isOpen, anchor !== null);

  return (
    <Modal transparent visible={isOpen} animationType="none" onRequestClose={onRequestClose}>
      <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={[styles.popup, anchor ?? styles.unmeasured]}>
        <View ref={menuRef} role="menu" aria-label={label} style={styles.menu}>
          <ChosenMenuItemContext value={chosenItemRef}>
            <ScrollView>{children}</ScrollView>
          </ChosenMenuItemContext>
        </View>
        {footer}
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  popup: { position: 'absolute', gap: spacing.xs },
  unmeasured: { opacity: 0 },
  menu: {
    flexShrink: 1,
    minWidth: 180,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
}));
