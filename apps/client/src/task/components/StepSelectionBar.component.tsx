import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { PasteBesideButtonsProps, StepSelectionBarProps } from '../task.domain';

export function StepSelectionBar({
  selectedSteps,
  copiedStepCount,
  canEdit,
  onCopy,
  onPaste,
  onDone,
}: StepSelectionBarProps) {
  const styles = useStyles();
  const [target] = selectedSteps;
  const canPaste = canEdit && copiedStepCount > 0;
  const copiedText = copiedStepCount > 0 ? ` · ${toStepCount(copiedStepCount)} copied` : '';

  return (
    <View role="toolbar" aria-label="Selected steps" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite">
        {`${selectedSteps.length} selected${copiedText}`}
      </ThemedText>
      <View style={styles.actions}>
        <Button title="Copy" disabled={!canEdit || selectedSteps.length === 0} onPress={onCopy} />
        {canPaste && selectedSteps.length === 0 && (
          <Button title="Paste at the end" onPress={() => onPaste({ type: 'end' })} />
        )}
        {canPaste && selectedSteps.length === 1 && target !== undefined && (
          <PasteBesideButtons target={target} onPaste={onPaste} />
        )}
        <Button title="Done" variant="primary" onPress={onDone} />
      </View>
    </View>
  );
}

function PasteBesideButtons({ target, onPaste }: PasteBesideButtonsProps) {
  const name = target.title.trim() === '' ? 'the selected step' : target.title.trim();

  return (
    <>
      <Button
        title={`Paste before ${name}`}
        onPress={() => onPaste({ type: 'before', key: target.key })}
      />
      <Button
        title={`Paste after ${name}`}
        onPress={() => onPaste({ type: 'after', key: target.key })}
      />
    </>
  );
}

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const useStyles = themedStyles(colors => ({
  bar: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
}));
