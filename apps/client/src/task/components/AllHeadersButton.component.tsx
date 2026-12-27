import ListChevronsDownUp from 'lucide-react-native/icons/list-chevrons-down-up';
import ListChevronsUpDown from 'lucide-react-native/icons/list-chevrons-up-down';

import { IconButton } from '../../form/components/IconButton.component';
import type { AllHeadersButtonProps } from '../notes.domain';

export function AllHeadersButton({ subject, texts, headers }: AllHeadersButtonProps) {
  const allSwitch = headers.toAllSwitch(texts);

  if (allSwitch === 'none') {
    return null;
  }

  const isExpanding = allSwitch === 'expand';

  return (
    <IconButton
      label={`${isExpanding ? 'Expand' : 'Collapse'} all headers of the ${subject}`}
      icon={isExpanding ? ListChevronsUpDown : ListChevronsDownUp}
      isInBar
      onPress={() => headers.switchAll(texts)}
    />
  );
}
