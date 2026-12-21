import { toStepTimeText } from '@run-my-day/core/routine-run';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { type ComponentRef, useRef } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { RunStepSheetProps } from '../routine-run.domain';
import { RunProgress } from './RunProgress.component';
import { RunStepNames } from './RunStepNames.component';
import { RunStepRows } from './RunStepRows.component';

const ROW_ABOVE = 46;

export function RunStepSheet({ state, now, isOpen, onClose }: RunStepSheetProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { top, bottom } = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const currentTop = useRef(0);
  const onRequestClose = useCloseRequest(isOpen, onClose);
  const { routineName, steps, currentIndex } = state;
  const step = steps[currentIndex];

  return (
    <Modal transparent animationType="fade" visible={isOpen} onRequestClose={onRequestClose}>
      <View
        role="dialog"
        aria-label={`${routineName} steps`}
        aria-modal
        style={[styles.sheet, { paddingTop: spacing.md + top, paddingBottom: bottom }]}
      >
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
          <Pressable role="button" aria-label="Close steps" style={styles.close} onPress={onClose}>
            <ChevronDown
              size={20}
              color={colors.foreground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </Pressable>
        </View>
        <View style={styles.progress}>
          <RunProgress state={state} now={now} />
          {step !== undefined && <RunStepNames step={step} />}
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.rows}
          onLayout={() => scrollToRow(scrollRef.current, currentTop.current)}
          onContentSizeChange={() => scrollToRow(scrollRef.current, currentTop.current)}
        >
          <RunStepRows
            routineName={routineName}
            steps={steps}
            currentIndex={currentIndex}
            currentTimeText={toStepTimeText(state, now)}
            onCurrentRowLayout={top => {
              currentTop.current = top;
              scrollToRow(scrollRef.current, top);
            }}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

function scrollToRow(scrollView: ComponentRef<typeof ScrollView> | null, top: number): void {
  scrollView?.scrollTo({ y: Math.max(0, top - ROW_ABOVE), animated: false });
}

const useStyles = themedStyles(colors => ({
  sheet: { flex: 1, backgroundColor: colors.popover },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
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
  progress: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  scroll: { flex: 1 },
  rows: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
}));
