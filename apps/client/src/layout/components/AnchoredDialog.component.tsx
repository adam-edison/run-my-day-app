import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import type { AnchoredDialogProps, ViewElement } from '../layout.domain';
import { DialogHeader } from './DialogHeader.component';

export function AnchoredDialog({ title, isOpen, top, onClose, children }: AnchoredDialogProps) {
  const styles = useStyles();
  const dialogRef = useRef<ViewElement>(null);
  const onRequestClose = useCloseRequest(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  return (
    <Modal transparent animationType="none" visible={isOpen} onRequestClose={onRequestClose}>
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
          <View style={styles.contents}>{children}</View>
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
  contents: { flexShrink: 1, minHeight: 0 },
}));
