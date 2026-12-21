import { formatEstimate } from '@run-my-day/core/task';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MoveButtons } from '../../form/components/MoveButtons.component';
import { useEnterIgnored } from '../../form/hooks/use-enter-ignored.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { StepRowProps } from '../step.domain';
import { useScrollIntoView } from '../hooks/use-scroll-into-view.hook';
import { useHighlightedStep } from '../context/highlighted-step.context';
import { StepLoopButton } from './StepLoopButton.component';
import { StepRowLead } from './StepRowLead.component';
import { StepSettingsButton } from './StepSettingsButton.component';

const TITLE_LINE_HEIGHT = 22;
const TITLE_PADDING = 6;
const FIRST_LINE_HEIGHT = TITLE_LINE_HEIGHT + TITLE_PADDING * 2;

export function StepRow({
  step,
  index,
  stepCount,
  canEdit,
  canMarkDone,
  onRenameStep,
  onOpenEstimate,
  onOpenLoopCount,
  onOpenSettings,
  onOpenTimeSpent,
  onMoveStep,
  isSelected,
  onToggleSelected,
  isSortable = true,
}: StepRowProps) {
  const ignoreEnter = useEnterIgnored();
  const styles = useStyles();
  const colors = useThemeColors();
  const highlightedStep = useHighlightedStep();
  const isHighlighted = highlightedStep === step.key;
  const rowRef = useScrollIntoView(isHighlighted);
  const position = index + 1;
  const name = step.title.trim() === '' ? `step ${position}` : step.title.trim();
  const estimate = formatEstimate(step.estimateSeconds);
  const canChangeStep = canEdit && step.status !== 'done';

  return (
    <View
      ref={rowRef}
      role="listitem"
      aria-current={isHighlighted ? 'step' : undefined}
      style={[styles.row, isHighlighted && styles.highlightedRow]}
    >
      <View style={styles.mainLine}>
        <StepRowLead
          name={name}
          step={step}
          canMarkDone={canMarkDone}
          height={FIRST_LINE_HEIGHT}
          isSelected={isSelected}
          onToggleSelected={onToggleSelected}
          onOpenTimeSpent={onOpenTimeSpent}
          isSortable={isSortable}
        />
        <Text aria-hidden style={styles.number}>
          {position}
        </Text>
        {step.status === 'done' ? (
          <Text aria-label={`Step ${position}`} style={[styles.title, styles.titleBox]}>
            {step.title}
          </Text>
        ) : (
          <View style={styles.titleBox}>
            <Text aria-hidden style={[styles.title, styles.titleSizer]}>
              {step.title === '' ? ' ' : step.title}
            </Text>
            <TextInput
              aria-label={`Step ${position}`}
              placeholder="Step title"
              placeholderTextColor={colors.mutedForeground}
              value={step.title}
              editable={canEdit}
              focusable={canEdit}
              multiline
              submitBehavior="submit"
              style={[styles.title, StyleSheet.absoluteFill]}
              onChangeText={title => onRenameStep(step.key, title)}
              onKeyPress={ignoreEnter}
            />
          </View>
        )}
        <Pressable
          role="button"
          aria-label={`Change the length of ${name}, ${estimate}`}
          disabled={!canChangeStep}
          style={styles.estimateButton}
          onPress={() => onOpenEstimate(step.key)}
        >
          <ThemedText variant="muted" style={styles.estimate}>
            {estimate}
          </ThemedText>
        </Pressable>
      </View>
      <View style={styles.actionLine}>
        <View style={styles.settingButtons}>
          <StepLoopButton
            name={name}
            loopCount={step.loopCount}
            canEdit={canChangeStep}
            onPress={() => onOpenLoopCount(step.key)}
          />
          <StepSettingsButton
            name={name}
            waitForDone={step.waitForDone}
            canEdit={canChangeStep}
            onPress={() => onOpenSettings(step.key)}
          />
        </View>
        <MoveButtons
          name={name}
          index={index}
          count={stepCount}
          canMove={canChangeStep}
          onMove={toIndex => onMoveStep(step.key, toIndex)}
        />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    gap: spacing.xs,
    minHeight: rowMinHeight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  mainLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  actionLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settingButtons: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  number: {
    paddingVertical: TITLE_PADDING,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
    lineHeight: TITLE_LINE_HEIGHT,
  },
  titleBox: { flex: 1, minWidth: 0 },
  highlightedRow: {
    backgroundColor: colors.accent,
    borderColor: colors.primary,
  },
  title: {
    margin: 0,
    paddingHorizontal: 0,
    paddingVertical: TITLE_PADDING,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    lineHeight: TITLE_LINE_HEIGHT,
  },
  titleSizer: { opacity: 0 },
  estimateButton: {
    justifyContent: 'center',
    height: FIRST_LINE_HEIGHT,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
  },
  estimate: { fontSize: fontSize.caption },
}));
