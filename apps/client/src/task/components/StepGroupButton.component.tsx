import Layers from 'lucide-react-native/icons/layers';
import Ungroup from 'lucide-react-native/icons/ungroup';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import type { StepGroupButtonProps } from '../step-list-bar.domain';

export function StepGroupButton({
  canEdit,
  canGroup,
  selectedGroupCount,
  onGroup,
  onUngroup,
}: StepGroupButtonProps) {
  if (selectedGroupCount > 0) {
    return (
      <LabeledIconButton
        label="Ungroup selected groups"
        shortLabel="Ungroup"
        icon={Ungroup}
        disabled={!canEdit}
        onPress={onUngroup}
      />
    );
  }
  return (
    <LabeledIconButton
      label="Group selected steps"
      shortLabel="Group"
      icon={Layers}
      disabled={!canEdit || !canGroup}
      onPress={onGroup}
    />
  );
}
