import CheckCheck from 'lucide-react-native/icons/check-check';
import CircleOff from 'lucide-react-native/icons/circle-off';
import ClipboardPaste from 'lucide-react-native/icons/clipboard-paste';
import Copy from 'lucide-react-native/icons/copy';
import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { StepSelectionBarProps } from '../task.domain';
import { PasteMenu } from './PasteMenu.component';
import { UndoRedoButtons } from './UndoRedoButtons.component';

export function StepSelectionBar({
  undoControls,
  selectedSteps,
  stepCount,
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
  const [isPasteMenuOpen, setIsPasteMenuOpen] = useState(false);
  const isAllSelected = stepCount > 0 && selectedSteps.length === stepCount;
  const hasDoneStep = selectedSteps.some(step => step.status === 'done');
  const canPaste = canEdit && copiedStepCount > 0;
  const copiedText = copiedStepCount > 0 ? ` · ${toStepCount(copiedStepCount)} copied` : '';

  return (
    <View role="toolbar" aria-label="Selected steps" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite" style={styles.status}>
        {`${selectedSteps.length} selected${copiedText}`}
      </ThemedText>
      <View style={styles.actions}>
        {isAllSelected ? (
          <LabeledIconButton
            label="Select none"
            shortLabel="None"
            icon={CircleOff}
            onPress={onSelectNone}
          />
        ) : (
          <LabeledIconButton
            label="Select all"
            shortLabel="All"
            icon={CheckCheck}
            disabled={!canEdit}
            onPress={onSelectAll}
          />
        )}
        <LabeledIconButton
          label="Copy"
          shortLabel="Copy"
          icon={Copy}
          disabled={!canEdit || selectedSteps.length === 0}
          onPress={onCopy}
        />
        <LabeledIconButton
          label="Paste"
          shortLabel="Paste"
          icon={ClipboardPaste}
          disabled={!canPaste}
          onPress={() => setIsPasteMenuOpen(true)}
        />
        <LabeledIconButton
          label="Delete selected steps"
          shortLabel="Delete"
          icon={Trash2}
          disabled={!canEdit || selectedSteps.length === 0 || hasDoneStep}
          onPress={onDelete}
        />
        <UndoRedoButtons {...undoControls} />
        <LabeledIconButton label="Done" shortLabel="Done" icon={X} onPress={onDone} />
      </View>
      <PasteMenu
        isOpen={isPasteMenuOpen}
        firstStep={selectedSteps.at(0)}
        lastStep={selectedSteps.at(-1)}
        onPaste={position => {
          setIsPasteMenuOpen(false);
          onPaste(position);
        }}
        onClose={() => setIsPasteMenuOpen(false)}
      />
    </View>
  );
}

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const useStyles = themedStyles(colors => ({
  bar: {
    paddingTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  status: { paddingHorizontal: spacing.md },
  actions: { flexDirection: 'row' },
}));
