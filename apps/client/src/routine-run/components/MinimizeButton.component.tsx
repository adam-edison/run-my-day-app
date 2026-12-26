import ChevronDown from 'lucide-react-native/icons/chevron-down';

import { IconButton } from '../../form/components/IconButton.component';

export function MinimizeButton({ onPress }: { onPress: () => void }) {
  return <IconButton label="Minimize routine" icon={ChevronDown} isInBar onPress={onPress} />;
}
