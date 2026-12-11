import type { PropsWithChildren } from 'react';
import { Modal, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';

export function Dialog({
  title,
  isOpen,
  onClose,
  children,
}: PropsWithChildren<{ title: string; isOpen: boolean; onClose: () => void }>) {
  const styles = useStyles();

  return (
    <Modal transparent animationType="fade" visible={isOpen} onRequestClose={onClose}>
      <View style={styles.scrim}>
        <View role="dialog" aria-label={title} aria-modal style={styles.dialog}>
          <ThemedText variant="sectionTitle">{title}</ThemedText>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = themedStyles(colors => ({
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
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
}));
