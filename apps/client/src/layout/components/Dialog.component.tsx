import X from 'lucide-react-native/icons/x';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { DialogProps } from '../layout.domain';

export function Dialog({ title, isOpen, isDismissible = false, onClose, children }: DialogProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Modal transparent animationType="fade" visible={isOpen} onRequestClose={onClose}>
      <View style={styles.scrim}>
        {isDismissible && (
          <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={onClose} />
        )}
        <View role="dialog" aria-label={title} aria-modal style={styles.dialog}>
          <View style={styles.header}>
            <ThemedText variant="sectionTitle" style={styles.title}>
              {title}
            </ThemedText>
            {isDismissible && (
              <Pressable role="button" aria-label="Close" style={styles.close} onPress={onClose}>
                <X
                  size={18}
                  color={colors.mutedForeground}
                  strokeWidth={iconStrokeWidth}
                  aria-hidden
                />
              </Pressable>
            )}
          </View>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
  close: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
}));
