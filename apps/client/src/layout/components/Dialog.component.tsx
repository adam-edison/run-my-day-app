import { type DimensionValue, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import type { DialogProps } from '../layout.domain';
import { DialogContents } from './DialogContents.component';
import { DialogHeader } from './DialogHeader.component';

export function Dialog({
  title,
  isOpen,
  isDismissible = false,
  isHeaderHidden,
  header,
  footer,
  isFullScreenOnPhone = false,
  scrollRequest,
  onShow,
  onDismiss,
  onEscape,
  onClose,
  children,
}: DialogProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const isFullScreen = isFullScreenOnPhone && isPhone;
  const onRequestClose = useCloseRequest(isOpen, onEscape ?? onClose, isDismissible);

  return (
    <Modal
      transparent
      animationType="fade"
      visible={isOpen}
      onShow={onShow}
      onDismiss={onDismiss}
      onRequestClose={onRequestClose}
    >
      <View style={[styles.scrim, isFullScreen && styles.fullScreenScrim]}>
        {isDismissible && (
          <Pressable aria-hidden tabIndex={-1} style={StyleSheet.absoluteFill} onPress={onClose} />
        )}
        <View
          role="dialog"
          aria-label={title}
          aria-modal
          style={[
            styles.dialog,
            footer !== undefined && styles.scrollingDialog,
            isFullScreen && styles.fullScreenDialog,
          ]}
        >
          <DialogHeader
            title={title}
            header={header}
            isHidden={isHeaderHidden}
            isDismissible={isDismissible}
            onClose={onClose}
          />
          <DialogContents footer={footer} scrollRequest={scrollRequest}>
            {children}
          </DialogContents>
        </View>
      </View>
    </Modal>
  );
}

const fullScreenHeight: DimensionValue =
  Platform.OS === 'web' ? ('100dvh' as DimensionValue) : '100%';

const useStyles = themedStyles(colors => ({
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.scrim,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    gap: spacing.md,
    padding: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    boxShadow: colors.cardShadow,
  },
  scrollingDialog: { maxHeight: '100%' },
  fullScreenScrim: { justifyContent: 'flex-start', paddingHorizontal: 0, paddingVertical: 0 },
  fullScreenDialog: {
    maxWidth: '100%',
    height: fullScreenHeight,
    maxHeight: fullScreenHeight,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderWidth: 0,
    borderRadius: 0,
  },
}));
