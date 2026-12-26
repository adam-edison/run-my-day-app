import ClipboardPaste from 'lucide-react-native/icons/clipboard-paste';
import Copy from 'lucide-react-native/icons/copy';
import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import { toItemSteps, type StepItem } from '@run-my-day/core/task-editor';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { UndoRedoButtons } from '../../form/components/UndoRedoButtons.component';
import { SelectAllToggle } from '../../form/components/SelectAllToggle.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { StepSelectionBarProps } from '../step-list-bar.domain';
import { StepGroupButton } from './StepGroupButton.component';
import { PasteMenu } from './PasteMenu.component';

export function StepSelectionBar({
  undoControls,
  selection,
  copiedItems,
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
  const { steps, groupCount, isAllSelected, isGroupingAllowed } = selection;
  const isNothingSelected = steps.length + groupCount === 0;
  const canPaste = canEdit && copiedItems.length > 0;
  const copiedText = copiedItems.length > 0 ? `, ${toCopiedText(copiedItems)} copied` : '';

  return (
    <View role="toolbar" aria-label="Selected steps" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite" style={styles.status}>
        {`${toSelectedText(steps.length, groupCount)}${copiedText}`}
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
          disabled={!canEdit || isNothingSelected}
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
          canGroup={isGroupingAllowed}
          selectedGroupCount={groupCount}
          onGroup={onGroup}
          onUngroup={onUngroup}
        />
        <LabeledIconButton
          label="Delete selected steps"
          shortLabel="Delete"
          icon={Trash2}
          disabled={!canEdit || isNothingSelected}
          onPress={onDelete}
        />
        <UndoRedoButtons {...undoControls} />
        <LabeledIconButton label="Done" shortLabel="Done" icon={X} onPress={onDone} />
      </View>
      <PasteMenu
        isOpen={isPasteMenuOpen}
        selection={selection}
        onPaste={position => {
          setIsPasteMenuOpen(false);
          onPaste(position);
        }}
        onClose={() => setIsPasteMenuOpen(false)}
      />
    </View>
  );
}

function toCopiedText(items: StepItem[]): string {
  const groups = items.filter(item => item.type === 'group');
  const steps = items.filter(item => item.type === 'step').flatMap(toItemSteps);
  const parts = [
    ...(groups.length > 0 ? [toGroupCount(groups.length)] : []),
    ...(steps.length > 0 ? [toStepCount(steps.length)] : []),
  ];
  return parts.join(' and ');
}

function toSelectedText(stepCount: number, groupCount: number): string {
  if (groupCount === 0) {
    return `${stepCount} selected`;
  }
  const groups = toGroupCount(groupCount);
  return stepCount === 0
    ? `${groups} selected`
    : `${groups} and ${toStepCount(stepCount)} selected`;
}

function toGroupCount(count: number): string {
  return count === 1 ? '1 group' : `${count} groups`;
}

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const styles = StyleSheet.create({
  bar: { height: 70, justifyContent: 'space-between' },
  status: { paddingTop: spacing.xs, paddingHorizontal: spacing.md, fontSize: fontSize.caption },
  actions: { flexDirection: 'row' },
});
