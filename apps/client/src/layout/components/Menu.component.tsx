import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { ChosenMenuItemContext } from '../chosen-menu-item.context';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import { useMenuFocus } from '../hooks/use-menu-focus.hook';
import type { MenuPopupProps, MenuProps } from '../layout.domain';
import { toMenuPosition } from '../menu-position';

export function Menu({ isOpen, onClose, ...popup }: MenuProps) {
  const onRequestClose = useCloseRequest(isOpen, onClose);

  return (
    <Modal transparent visible={isOpen} animationType="none" onRequestClose={onRequestClose}>
      <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={onClose} />
      <MenuPopup {...popup} />
    </Modal>
  );
}

function MenuPopup({ label, anchor, footer, children }: MenuPopupProps) {
  const styles = useStyles();
  const [height, setHeight] = useState<number | null>(null);
  const position = anchor === null || height === null ? null : toMenuPosition(anchor, height);
  const { menuRef, chosenItemRef } = useMenuFocus(position !== null);

  return (
    <View
      style={[styles.popup, position ?? styles.unmeasured]}
      onLayout={event => setHeight(current => current ?? event.nativeEvent.layout.height)}
    >
      <View ref={menuRef} role="menu" aria-label={label} style={styles.menu}>
        <ChosenMenuItemContext value={chosenItemRef}>
          <ScrollView>{children}</ScrollView>
        </ChosenMenuItemContext>
      </View>
      <View style={styles.footer}>{footer}</View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  popup: {
    position: 'absolute',
    minWidth: 180,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    boxShadow: `0 0 0 1px ${colors.border}, ${colors.cardShadow}`,
  },
  unmeasured: { top: 0, left: 0, opacity: 0 },
  menu: { flexShrink: 1, padding: spacing.xs },
  footer: { paddingHorizontal: spacing.md },
}));
