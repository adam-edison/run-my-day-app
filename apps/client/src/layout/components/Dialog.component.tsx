import { type DimensionValue, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import { useFocusReturn } from '../hooks/use-focus-return.hook';
import type { DialogProps } from '../layout.domain';
import { DialogContents } from './DialogContents.component';
import { DialogHeader } from './DialogHeader.component';
import { RaisedSurface } from './RaisedSurface.component';

export function Dialog({
  title,
  isOpen,
  isDismissible = true,
  isHeaderHidden,
  header,
  footer,
  isFullScreenOnPhone,
  hasHeaderBar,
  isNearTop,
  isUnpadded,
  onShow,
  onDismiss,
  onEscape,
  onClose,
  onPressOutside = onClose,
  children,
}: DialogProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const isFullScreen = isFullScreenOnPhone === true && isPhone;
  const onRequestClose = useCloseRequest(isOpen, onEscape ?? onClose, isDismissible);
  const returnFocus = useFocusReturn(isOpen, onDismiss);
  const contents = (
    <>
      <DialogHeader
        title={title}
        header={header}
        isHidden={isHeaderHidden}
        isBar={hasHeaderBar}
        isDismissible={isDismissible}
        onClose={onClose}
      />
      <DialogContents footer={footer}>{children}</DialogContents>
    </>
  );
  const dialogProps = { role: 'dialog', 'aria-label': title, 'aria-modal': true } as const;

  return (
    <Modal
      transparent
      animationType="none"
      visible={isOpen}
      onShow={onShow}
      onDismiss={returnFocus}
      onRequestClose={onRequestClose}
    >
      {isFullScreen ? (
        <View {...dialogProps} style={[styles.fullScreenDialog, hasHeaderBar && styles.barDialog]}>
          {contents}
        </View>
      ) : (
        <View style={[styles.scrim, isNearTop && styles.nearTop]}>
          {isDismissible && (
            <Pressable
              aria-hidden
              tabIndex={-1}
              style={StyleSheet.absoluteFill}
              onPress={onPressOutside}
            />
          )}
          <RaisedSurface
            {...dialogProps}
            shape="dialog"
            style={[styles.dialog, ...toContentStyles(styles, { footer, isUnpadded })]}
          >
            {contents}
          </RaisedSurface>
        </View>
      )}
    </Modal>
  );
}

function toContentStyles(
  styles: ReturnType<typeof useStyles>,
  { footer, isUnpadded = false }: Pick<DialogProps, 'footer' | 'isUnpadded'>
) {
  const canScroll = isUnpadded || footer !== undefined;
  return [isUnpadded && styles.unpaddedDialog, canScroll && styles.scrollingDialog];
}

const fullScreenHeight: DimensionValue =
  Platform.OS === 'web' ? ('100dvh' as DimensionValue) : '100%';

const nearTopOffset = 92;

const useStyles = themedStyles(colors => ({
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: spacing.md,
    backgroundColor: colors.scrim,
  },
  nearTop: { justifyContent: 'flex-start', paddingTop: nearTopOffset },
  dialog: { width: '100%', maxWidth: 420, gap: spacing.md, padding: 14 },
  unpaddedDialog: { gap: 0, padding: 0 },
  scrollingDialog: { maxHeight: '100%' },
  fullScreenDialog: {
    width: '100%',
    height: fullScreenHeight,
    gap: spacing.sm,
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: colors.card,
  },
  barDialog: { paddingHorizontal: 0, paddingVertical: 0 },
}));
