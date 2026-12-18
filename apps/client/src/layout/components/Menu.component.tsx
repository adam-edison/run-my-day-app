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
  const { menuRef, chosenItemRef } = useMenuFocus(true, position !== null);

  return (
    <View
      ref={menuRef}
      role="menu"
      aria-label={label}
      style={[styles.popup, position ?? styles.unmeasured]}
      onLayout={event => setHeight(current => current ?? event.nativeEvent.layout.height)}
    >
      <ChosenMenuItemContext value={chosenItemRef}>
        <ScrollView style={styles.items}>{children}</ScrollView>
      </ChosenMenuItemContext>
      {footer}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  popup: {
    position: 'absolute',
    gap: spacing.xs,
    minWidth: 180,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
  unmeasured: { top: 0, left: 0, opacity: 0 },
  items: { flexShrink: 1 },
}));
