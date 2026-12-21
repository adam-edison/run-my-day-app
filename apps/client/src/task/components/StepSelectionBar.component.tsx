import ClipboardPaste from 'lucide-react-native/icons/clipboard-paste';
import Copy from 'lucide-react-native/icons/copy';
import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { UndoRedoButtons } from '../../form/components/UndoRedoButtons.component';
import { SelectAllToggle } from '../../form/components/SelectAllToggle.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StepSelectionBarProps } from '../step.domain';
import { StepGroupButton } from './StepGroupButton.component';
import { PasteMenu } from './PasteMenu.component';

export function StepSelectionBar({
  undoControls,
  selectedSteps,
  selectedGroupCount,
  stepCount,
  copiedStepCount,
  canEdit,
  onSelectAll,
  onSelectNone,
  onCopy,
  onDelete,
  onPaste,
  onGroup,
  onUngroup,
  onDone,
}: StepSelectionBarProps) {
  const [isPasteMenuOpen, setIsPasteMenuOpen] = useState(false);
  const isAllSelected = stepCount > 0 && selectedSteps.length === stepCount;
  const selectedCount = selectedSteps.length + selectedGroupCount;
  const hasDoneStep = selectedSteps.some(step => step.status === 'done');
  const canPaste = canEdit && copiedStepCount > 0;
  const copiedText = copiedStepCount > 0 ? ` · ${toStepCount(copiedStepCount)} copied` : '';

  return (
    <View role="toolbar" aria-label="Selected steps" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite" style={styles.status}>
        {`${toSelectedText(selectedSteps.length, selectedGroupCount)}${copiedText}`}
      </ThemedText>
      <View style={styles.actions}>
        <SelectAllToggle
          isAllSelected={isAllSelected}
          canSelect={canEdit}
          onSelectAll={onSelectAll}
          onSelectNone={onSelectNone}
        />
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
        <StepGroupButton
          canEdit={canEdit}
          selectedGroupCount={selectedGroupCount}
          selectedStepCount={selectedSteps.length}
          onGroup={onGroup}
          onUngroup={onUngroup}
        />
        <LabeledIconButton
          label="Delete selected steps"
          shortLabel="Delete"
          icon={Trash2}
          disabled={!canEdit || selectedCount === 0 || hasDoneStep}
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

function toSelectedText(stepCount: number, groupCount: number): string {
  if (groupCount === 0) {
    return `${stepCount} selected`;
  }
  const groups = groupCount === 1 ? '1 group' : `${groupCount} groups`;
  return stepCount === 0
    ? `${groups} selected`
    : `${groups} and ${toStepCount(stepCount)} selected`;
}

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const styles = StyleSheet.create({
  bar: { paddingTop: spacing.md },
  status: { paddingHorizontal: spacing.md },
  actions: { flexDirection: 'row' },
});
