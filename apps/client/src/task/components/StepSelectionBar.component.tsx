import CheckCheck from 'lucide-react-native/icons/check-check';
import CircleOff from 'lucide-react-native/icons/circle-off';
import Copy from 'lucide-react-native/icons/copy';
import ListEnd from 'lucide-react-native/icons/list-end';
import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { StepSelectionBarProps } from '../task.domain';
import { PasteAfterIcon, PasteBeforeIcon } from './PasteRowsIcon.component';
import { UndoRedoButtons } from './UndoRedoButtons.component';

export function StepSelectionBar({
  undoControls,
  selectedSteps,
  copiedStepCount,
  canEdit,
  onSelectAll,
  onSelectNone,
  onCopy,
  onDelete,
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
        <LabeledIconButton
          label="Select all"
          shortLabel="All"
          icon={CheckCheck}
          disabled={!canEdit}
          onPress={onSelectAll}
        />
        <LabeledIconButton
          label="Select none"
          shortLabel="None"
          icon={CircleOff}
          disabled={selectedSteps.length === 0}
          onPress={onSelectNone}
        />
        <LabeledIconButton
          label="Copy"
          shortLabel="Copy"
          icon={Copy}
          disabled={!canEdit || selectedSteps.length === 0}
          onPress={onCopy}
        />
        <LabeledIconButton
          label={first === undefined ? 'Paste before' : `Paste before ${toName(first.title)}`}
          shortLabel="Before"
          icon={PasteBeforeIcon}
          disabled={!canPaste || first === undefined}
          onPress={() => first !== undefined && onPaste({ type: 'before', key: first.key })}
        />
        <LabeledIconButton
          label={last === undefined ? 'Paste after' : `Paste after ${toName(last.title)}`}
          shortLabel="After"
          icon={PasteAfterIcon}
          disabled={!canPaste || last === undefined}
          onPress={() => last !== undefined && onPaste({ type: 'after', key: last.key })}
        />
        <LabeledIconButton
          label="Paste at the end"
          shortLabel="End"
          icon={ListEnd}
          disabled={!canPaste}
          onPress={() => onPaste({ type: 'end' })}
        />
        <LabeledIconButton
          label="Delete selected steps"
          shortLabel="Delete"
          icon={Trash2}
          disabled={!canEdit || selectedSteps.length === 0}
          onPress={onDelete}
        />
        <UndoRedoButtons {...undoControls} />
        <LabeledIconButton label="Done" shortLabel="Done" icon={X} onPress={onDone} />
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
  actions: { flexDirection: 'row', gap: spacing.xs },
}));
