import ClipboardPaste from 'lucide-react-native/icons/clipboard-paste';
import Copy from 'lucide-react-native/icons/copy';
import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import type { StepItem } from '@run-my-day/core/task-editor';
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
  const { items, isAllSelected, isGroupingAllowed } = selection;
  const isNothingSelected = items.length === 0;
  const isOnlyGroups = !isNothingSelected && items.every(item => item.type === 'group');
  const canGroupGroups = items.length > 1 && isGroupingAllowed;
  const canPaste = canEdit && copiedItems.length > 0;
  const copiedText = copiedItems.length > 0 ? `, ${toCountText(copiedItems)} copied` : '';

  return (
    <View role="toolbar" aria-label="Selected steps" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite" style={styles.status}>
        {`${toSelectedText(items)}${copiedText}`}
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
          canUngroup={isOnlyGroups && !canGroupGroups}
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

function toCountText(items: StepItem[]): string {
  const groups = items.filter(item => item.type === 'group');
  const steps = items.filter(item => item.type === 'step');
  const parts = [
    ...(groups.length > 0 ? [toGroupCount(groups.length)] : []),
    ...(steps.length > 0 ? [toStepCount(steps.length)] : []),
  ];
  return parts.join(' and ');
}

function toSelectedText(items: StepItem[]): string {
  const hasGroup = items.some(item => item.type === 'group');
  return `${hasGroup ? toCountText(items) : items.length} selected`;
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
