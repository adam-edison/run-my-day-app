import ChevronDown from 'lucide-react-native/icons/chevron-down';

import { IconButton } from '../../form/components/IconButton.component';
import type { MinimizeButtonProps } from '../routine-run.domain';

export function MinimizeButton({ sourceType, onPress }: MinimizeButtonProps) {
  return (
    <IconButton label={`Minimize ${sourceType}`} icon={ChevronDown} isInBar onPress={onPress} />
  );
}
