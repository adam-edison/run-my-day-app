import { toOfflineReason } from '@run-my-day/core/connection';
import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import type { ViewElement } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { OfflineReasonsProps } from '../connection.domain';

export function OfflineReasons({ isOpen, top, offlineCauses, onClose }: OfflineReasonsProps) {
  const styles = useStyles();
  const onRequestClose = useCloseRequest(isOpen, onClose);
  const dialogRef = useRef<ViewElement>(null);

  useEffect(() => {
    if (isOpen && top !== null) {
      dialogRef.current?.focus();
    }
  }, [isOpen, top]);

  return (
    <Modal transparent visible={isOpen} animationType="none" onRequestClose={onRequestClose}>
      <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={onClose} />
      <View
        ref={dialogRef}
        role="dialog"
        aria-label="Offline"
        aria-modal
        tabIndex={-1}
        style={[styles.popover, top === null ? styles.unmeasured : { top }]}
      >
        <Text style={styles.title}>Offline</Text>
        <View role="list" style={styles.list}>
          {offlineCauses.map(cause => (
            <Text key={cause} role="listitem" style={styles.reason}>
              {toOfflineReason(cause)}
            </Text>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  popover: {
    position: 'absolute',
    right: spacing.lg,
    width: 264,
    gap: spacing.sm,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
  unmeasured: { opacity: 0 },
  title: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
  list: { gap: 6 },
  reason: {
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.label,
    lineHeight: 20,
  },
}));
