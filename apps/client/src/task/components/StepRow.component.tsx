import { formatEstimate } from '@run-my-day/core/task';
import { Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import {
  rowFirstLineHeight,
  rowTitleLineHeight,
  rowTitlePadding,
  type StepRowProps,
} from '../step.domain';
import { useScrollIntoView } from '../hooks/use-scroll-into-view.hook';
import { useHighlightedStep } from '../context/highlighted-step.context';
import { RowTitleField } from './RowTitleField.component';
import { StepRowActions } from './StepRowActions.component';
import { StepRowLead } from './StepRowLead.component';

export function StepRow({
  step,
  index,
  progressText,
  canEdit,
  canMarkDone,
  onRenameStep,
  onOpenEstimate,
  onOpenLoopCount,
  onOpenSettings,
  onOpenTimeSpent,
  onMoveUp,
  onMoveDown,
  isSelected,
  onToggleSelected,
  isSortable = true,
}: StepRowProps) {
  const styles = useStyles();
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
          height={rowFirstLineHeight}
          isSelected={isSelected}
          onToggleSelected={onToggleSelected}
          onOpenTimeSpent={onOpenTimeSpent}
          isSortable={isSortable}
        />
        <Text aria-hidden style={styles.number}>
          {position}
        </Text>
        <RowTitleField
          label={`Step ${position}`}
          placeholder="Step title"
          value={step.title}
          canEdit={canEdit}
          isReadOnly={step.status === 'done'}
          onChange={title => onRenameStep(step.key, title)}
        />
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
      <StepRowActions
        name={name}
        step={step}
        progressText={progressText}
        canEdit={canEdit}
        onOpenLoopCount={onOpenLoopCount}
        onOpenSettings={onOpenSettings}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
      />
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
  number: {
    paddingVertical: rowTitlePadding,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
    lineHeight: rowTitleLineHeight,
  },
  highlightedRow: {
    backgroundColor: colors.accent,
    borderColor: colors.primary,
  },
  estimateButton: {
    justifyContent: 'center',
    height: rowFirstLineHeight,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
  },
  estimate: { fontSize: fontSize.caption },
}));
