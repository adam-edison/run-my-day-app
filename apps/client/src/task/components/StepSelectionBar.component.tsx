import BetweenHorizontalEnd from 'lucide-react-native/icons/between-horizontal-end';
import BetweenHorizontalStart from 'lucide-react-native/icons/between-horizontal-start';
import CheckCheck from 'lucide-react-native/icons/check-check';
import CircleOff from 'lucide-react-native/icons/circle-off';
import Copy from 'lucide-react-native/icons/copy';
import ListEnd from 'lucide-react-native/icons/list-end';
import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { StepSelectionBarProps } from '../task.domain';

export function StepSelectionBar({
  selectedSteps,
  copiedStepCount,
  canEdit,
  onSelectAll,
  onSelectNone,
  onCopy,
  onPaste,
  onDone,
}: StepSelectionBarProps) {
  const styles = useStyles();
  const first = selectedSteps.at(0);
  const last = selectedSteps.at(-1);
  const canPaste = canEdit && copiedStepCount > 0;
  const copiedText = copiedStepCount > 0 ? ` · ${toStepCount(copiedStepCount)} copied` : '';

  return (
    <View role="toolbar" aria-label="Selected steps" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite">
        {`${selectedSteps.length} selected${copiedText}`}
      </ThemedText>
      <View style={styles.actions}>
        <IconButton
          label="Select all"
          icon={CheckCheck}
          disabled={!canEdit}
          onPress={onSelectAll}
        />
        <IconButton
          label="Select none"
          icon={CircleOff}
          disabled={selectedSteps.length === 0}
          onPress={onSelectNone}
        />
        <IconButton
          label="Copy"
          icon={Copy}
          disabled={!canEdit || selectedSteps.length === 0}
          onPress={onCopy}
        />
        <IconButton
          label={first === undefined ? 'Paste before' : `Paste before ${toName(first.title)}`}
          icon={BetweenHorizontalStart}
          disabled={!canPaste || first === undefined}
          onPress={() => first !== undefined && onPaste({ type: 'before', key: first.key })}
        />
        <IconButton
          label={last === undefined ? 'Paste after' : `Paste after ${toName(last.title)}`}
          icon={BetweenHorizontalEnd}
          disabled={!canPaste || last === undefined}
          onPress={() => last !== undefined && onPaste({ type: 'after', key: last.key })}
        />
        <IconButton
          label="Paste at the end"
          icon={ListEnd}
          disabled={!canPaste}
          onPress={() => onPaste({ type: 'end' })}
        />
        <IconButton label="Done" icon={X} onPress={onDone} />
      </View>
    </View>
  );
}

function toName(title: string): string {
  return title.trim() === '' ? 'the selected step' : title.trim();
}

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const useStyles = themedStyles(colors => ({
  bar: {
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
}));
