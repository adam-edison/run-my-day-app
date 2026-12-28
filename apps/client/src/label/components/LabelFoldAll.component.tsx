import ListChevronsDownUp from 'lucide-react-native/icons/list-chevrons-down-up';
import ListChevronsUpDown from 'lucide-react-native/icons/list-chevrons-up-down';

import { IconButton } from '../../form/components/IconButton.component';
import type { LabelFoldAllProps } from '../label.domain';

export function LabelFoldAll({ folds: { allSwitch, switchAll } }: LabelFoldAllProps) {
  if (allSwitch === 'none') {
    return null;
  }

  const isExpanding = allSwitch === 'expand';

  return (
    <IconButton
      label={isExpanding ? 'Expand all tags' : 'Collapse all tags'}
      icon={isExpanding ? ListChevronsUpDown : ListChevronsDownUp}
      isInBar
      onPress={switchAll}
    />
  );
}
