import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { OutlineSheetProps } from '../outline.domain';
import { outlineMessages } from '../outline.messages';
import { OutlineRow } from './OutlineRow.component';

export function OutlineSheet({ isOpen, status, onClose, onRetry, onPressLine }: OutlineSheetProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { bottom } = useSafeAreaInsets();
  const onRequestClose = useCloseRequest(isOpen, onClose);

  return (
    <Modal transparent animationType="fade" visible={isOpen} onRequestClose={onRequestClose}>
      <View style={styles.backdrop}>
        <Pressable aria-hidden tabIndex={-1} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          role="dialog"
          aria-label={outlineMessages.title}
          aria-modal
          style={[styles.panel, { paddingBottom: spacing.lg + bottom }]}
        >
          <View aria-hidden style={styles.grip} />
          <View style={styles.head}>
            <ThemedText role="heading" aria-level={2} variant="sectionTitle" style={styles.heading}>
              {outlineMessages.title}
            </ThemedText>
            <Pressable
              role="button"
              aria-label={outlineMessages.close}
              style={styles.closeButton}
              onPress={onClose}
            >
              <ChevronDown
                size={20}
                color={colors.foreground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            </Pressable>
          </View>
          <OutlineBody status={status} onRetry={onRetry} onPressLine={onPressLine} />
        </View>
      </View>
    </Modal>
  );
}

function OutlineBody({
  status,
  onRetry,
  onPressLine,
}: Pick<OutlineSheetProps, 'status' | 'onRetry' | 'onPressLine'>) {
  const styles = useStyles();
  if (status.phase === 'loading') {
    return (
      <ThemedText aria-live="polite" style={styles.body}>
        {outlineMessages.loading}
      </ThemedText>
    );
  }
  if (status.phase === 'failed') {
    return (
      <View style={styles.body}>
        <ThemedText>{outlineMessages.failed}</ThemedText>
        <Button title={outlineMessages.tryAgain} onPress={onRetry} />
      </View>
    );
  }
  return (
    <ScrollView style={styles.bodyScroll}>
      <View role="list" aria-label="Outline" style={styles.rows}>
        {status.lines.map(line => (
          <OutlineRow key={line.key} line={line} onPress={onPressLine} />
        ))}
      </View>
    </ScrollView>
  );
}

const useStyles = themedStyles(colors => ({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  panel: {
    maxHeight: '85%',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
    backgroundColor: colors.popover,
  },
  grip: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginBottom: spacing.sm,
    backgroundColor: colors.input,
    borderRadius: radius.pill,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingBottom: spacing.sm,
  },
  heading: { flex: 1, minWidth: 0, fontSize: fontSize.cardTitle },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: radius.pill,
  },
  body: { gap: spacing.md, padding: spacing.lg },
  bodyScroll: { flexShrink: 1 },
  rows: { gap: spacing.xxs, paddingBottom: spacing.sm },
}));
