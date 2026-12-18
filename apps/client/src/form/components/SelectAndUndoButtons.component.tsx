import ListChecks from 'lucide-react-native/icons/list-checks';

import type { SelectAndUndoButtonsProps } from '../editor.domain';
import { LabeledIconButton } from './LabeledIconButton.component';
import { UndoRedoButtons } from './UndoRedoButtons.component';

export function SelectAndUndoButtons({
  selectLabel,
  canSelect,
  onSelect,
  undoControls,
}: SelectAndUndoButtonsProps) {
  return (
    <>
      <LabeledIconButton
        label={selectLabel}
        shortLabel="Select"
        icon={ListChecks}
        disabled={!canSelect}
        onPress={onSelect}
      />
      <UndoRedoButtons {...undoControls} />
    </>
  );
}
