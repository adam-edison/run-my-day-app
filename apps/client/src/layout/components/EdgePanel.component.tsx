import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import { useFocusReturn } from '../hooks/use-focus-return.hook';
import type { EdgePanelProps } from '../layout.domain';
import { PageScrollProvider } from './PageScrollProvider.component';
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
  onShow,
  onDismiss,
  onClose,
  children,
}: EdgePanelProps) {
  const styles = useStyles();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const onRequestClose = useCloseRequest(isOpen, onClose);
  const returnFocus = useFocusReturn(isOpen, onDismiss);

  return (
    <Modal
      transparent
      animationType="none"
      visible={isOpen}
      onShow={onShow}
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
            <PageScrollProvider scrollRef={scrollRef}>
              <Animated.ScrollView
                ref={scrollRef}
                automaticallyAdjustKeyboardInsets
                keyboardShouldPersistTaps="handled"
                style={styles.contents}
              >
                {children}
              </Animated.ScrollView>
            </PageScrollProvider>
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
