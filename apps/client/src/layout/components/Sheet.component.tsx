import { useRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { useEscapeKey } from '../hooks/use-escape-key.hook';
import type { SheetProps, ViewElement } from '../layout.domain';
import { DialogHeader } from './DialogHeader.component';

export function Sheet({ title, isOpen, onClose, children }: SheetProps) {
  const styles = useStyles();
  const sheetRef = useRef<ViewElement>(null);
  useEscapeKey(isOpen, onClose, sheetRef);

  return (
    <Modal transparent animationType="slide" visible={isOpen} onRequestClose={onClose}>
      <View style={styles.scrim}>
        <Pressable aria-hidden tabIndex={-1} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View ref={sheetRef} role="dialog" aria-label={title} aria-modal style={styles.sheet}>
          <View aria-hidden style={styles.handle} />
          <DialogHeader title={title} isDismissible onClose={onClose} />
          <ScrollView contentContainerStyle={styles.contents}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  sheet: {
    maxHeight: '85%',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    backgroundColor: colors.card,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  contents: { paddingBottom: spacing.xl },
}));
