import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import { useFocusReturn } from '../hooks/use-focus-return.hook';
import type { EdgePanelProps } from '../layout.domain';
import { PanelHeader } from './PanelHeader.component';
import { RaisedSurface } from './RaisedSurface.component';

export function EdgePanel({
  shape,
  title,
  closeLabel,
  isOpen,
  header,
  scrimStyle,
  style,
  hasList = false,
  onDismiss,
  onClose,
  children,
}: EdgePanelProps) {
  const styles = useStyles();
  const onRequestClose = useCloseRequest(isOpen, onClose);
  const returnFocus = useFocusReturn(isOpen, onDismiss);

  return (
    <Modal
      transparent
      animationType="none"
      visible={isOpen}
      onDismiss={returnFocus}
      onRequestClose={onRequestClose}
    >
      <View style={[styles.scrim, scrimStyle]}>
        <Pressable aria-hidden tabIndex={-1} style={StyleSheet.absoluteFill} onPress={onClose} />
        <RaisedSurface shape={shape} role="dialog" aria-label={title} aria-modal style={style}>
          <PanelHeader title={title} closeLabel={closeLabel} onClose={onClose} />
          {header}
          {hasList ? (
            <View style={styles.list}>{children}</View>
          ) : (
            <ScrollView
              automaticallyAdjustKeyboardInsets
              keyboardShouldPersistTaps="handled"
              style={styles.contents}
            >
              {children}
            </ScrollView>
          )}
        </RaisedSurface>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  scrim: { flex: 1, backgroundColor: colors.scrim },
  contents: { flexShrink: 1 },
  list: { flex: 1, minHeight: 0 },
}));
