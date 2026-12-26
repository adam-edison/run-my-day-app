import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import { ChosenMenuItemContext } from '../chosen-menu-item.context';
import { useMenuFocus } from '../hooks/use-menu-focus.hook';
import type { MenuPopupProps, MenuProps } from '../layout.domain';
import { toMenuPosition } from '../menu-position';
import { AnchoredModal } from './AnchoredModal.component';
import { RaisedSurface } from './RaisedSurface.component';

export function Menu({ isOpen, onDismiss, onClose, ...popup }: MenuProps) {
  return (
    <AnchoredModal isOpen={isOpen} onDismiss={onDismiss} onClose={onClose}>
      <MenuPopup {...popup} />
    </AnchoredModal>
  );
}

function MenuPopup({ label, anchor, footer, children }: MenuPopupProps) {
  const [height, setHeight] = useState<number | null>(null);
  const position = anchor === null || height === null ? null : toMenuPosition(anchor, height);
  const { menuRef, chosenItemRef } = useMenuFocus(position !== null);

  return (
    <RaisedSurface
      shape="menu"
      style={[styles.popup, position ?? styles.unmeasured]}
      onLayout={event => setHeight(current => current ?? event.nativeEvent.layout.height)}
    >
      <View ref={menuRef} role="menu" aria-label={label} style={styles.menu}>
        <ChosenMenuItemContext value={chosenItemRef}>
          <ScrollView>{children}</ScrollView>
        </ChosenMenuItemContext>
      </View>
      <View style={styles.footer}>{footer}</View>
    </RaisedSurface>
  );
}

const styles = StyleSheet.create({
  popup: { position: 'absolute', maxWidth: 340 },
  unmeasured: { top: 0, left: 0, opacity: 0 },
  menu: { flexShrink: 1, paddingVertical: 5 },
  footer: { paddingHorizontal: spacing.md },
});
