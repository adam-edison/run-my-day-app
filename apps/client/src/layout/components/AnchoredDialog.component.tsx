import { useEffect, useRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { useEscapeKey } from '../hooks/use-escape-key.hook';
import type { AnchoredDialogProps, ViewElement } from '../layout.domain';
import { DialogHeader } from './DialogHeader.component';

export function AnchoredDialog({ title, isOpen, top, onClose, children }: AnchoredDialogProps) {
  const styles = useStyles();
  const dialogRef = useRef<ViewElement>(null);
  useEscapeKey(isOpen, onClose, dialogRef);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  return (
    <Modal transparent animationType="none" visible={isOpen} onRequestClose={onClose}>
      <View style={[styles.scrim, top === null ? styles.unmeasured : { paddingTop: top }]}>
        <Pressable aria-hidden tabIndex={-1} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          ref={dialogRef}
          role="dialog"
          aria-label={title}
          aria-modal
          tabIndex={-1}
          style={styles.dialog}
        >
          <DialogHeader title={title} isDismissible onClose={onClose} />
          <ScrollView style={styles.scroll}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  scrim: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    backgroundColor: colors.scrim,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    gap: spacing.sm,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    boxShadow: colors.cardShadow,
  },
  unmeasured: { opacity: 0 },
  scroll: { flexShrink: 1 },
}));
