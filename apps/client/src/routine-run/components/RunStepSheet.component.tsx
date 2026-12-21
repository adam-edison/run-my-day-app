import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { type ComponentRef, useRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { RunStepSheetProps } from '../routine-run.domain';
import { RunStepRows } from './RunStepRows.component';

const ROW_ABOVE = 46;

export function RunStepSheet({
  routineName,
  steps,
  currentIndex,
  isOpen,
  onClose,
}: RunStepSheetProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { bottom } = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const currentTop = useRef(0);
  const onRequestClose = useCloseRequest(isOpen, onClose);

  return (
    <Modal transparent animationType="fade" visible={isOpen} onRequestClose={onRequestClose}>
      <View style={styles.scrim}>
        <Pressable aria-hidden tabIndex={-1} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          role="dialog"
          aria-label={`${routineName} steps`}
          aria-modal
          style={[styles.sheet, { paddingBottom: spacing.lg + bottom }]}
        >
          <View aria-hidden style={styles.handle} />
          <View style={styles.header}>
            <ThemedText
              role="heading"
              aria-level={2}
              variant="sectionTitle"
              numberOfLines={2}
              style={styles.title}
            >
              {routineName}
            </ThemedText>
            <Pressable
              role="button"
              aria-label="Close steps"
              style={styles.close}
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
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            onLayout={() => scrollToRow(scrollRef.current, currentTop.current)}
            onContentSizeChange={() => scrollToRow(scrollRef.current, currentTop.current)}
          >
            <RunStepRows
              routineName={routineName}
              steps={steps}
              currentIndex={currentIndex}
              onCurrentRowLayout={top => {
                currentTop.current = top;
                scrollToRow(scrollRef.current, top);
              }}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function scrollToRow(scrollView: ComponentRef<typeof ScrollView> | null, top: number): void {
  scrollView?.scrollTo({ y: Math.max(0, top - ROW_ABOVE), animated: false });
}

const useStyles = themedStyles(colors => ({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  sheet: {
    maxHeight: '85%',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    backgroundColor: colors.popover,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginBottom: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.input,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: { flex: 1, minWidth: 0, fontSize: fontSize.cardTitle },
  close: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: radius.pill,
  },
  scroll: { flexShrink: 1 },
}));
