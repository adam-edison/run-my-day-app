import CheckCheck from 'lucide-react-native/icons/check-check';
import CircleOff from 'lucide-react-native/icons/circle-off';

import type { SelectAllToggleProps } from '../row-controls.domain';
import { LabeledIconButton } from './LabeledIconButton.component';

export function SelectAllToggle({
  isAllSelected,
  canSelect,
  onSelectAll,
  onSelectNone,
}: SelectAllToggleProps) {
  if (isAllSelected) {
    return (
      <LabeledIconButton
        label="Select none"
        shortLabel="None"
        icon={CircleOff}
        onPress={onSelectNone}
      />
    );
  }

  return (
    <LabeledIconButton
      label="Select all"
      shortLabel="All"
      icon={CheckCheck}
      disabled={!canSelect}
      onPress={onSelectAll}
    />
  );
}
