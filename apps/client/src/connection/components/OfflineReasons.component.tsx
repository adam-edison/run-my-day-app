import { toOfflineReason } from '@run-my-day/core/connection';
import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { RaisedSurface } from '../../layout/components/RaisedSurface.component';
import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import type { ViewElement } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { OfflineReasonsProps } from '../connection.domain';

export function OfflineReasons({ isOpen, top, offlineCauses, onClose }: OfflineReasonsProps) {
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
      <RaisedSurface
        ref={dialogRef}
        shape="menu"
        role="dialog"
        aria-label="Offline"
        aria-modal
        tabIndex={-1}
        style={[styles.popover, top === null ? styles.unmeasured : { top }]}
      >
        <ThemedText style={styles.title}>Offline</ThemedText>
        <View role="list" style={styles.list}>
          {offlineCauses.map(cause => (
            <ThemedText key={cause} role="listitem" variant="muted">
              {toOfflineReason(cause)}
            </ThemedText>
          ))}
        </View>
      </RaisedSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  popover: {
    position: 'absolute',
    right: spacing.sm,
    minWidth: 230,
    maxWidth: 340,
    gap: spacing.xs,
    paddingVertical: 15,
    paddingHorizontal: 14,
  },
  unmeasured: { opacity: 0 },
  title: { fontFamily: fontFamily.semibold },
  list: { gap: spacing.xs },
});
