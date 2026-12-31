import ArrowRightLeft from 'lucide-react-native/icons/arrow-right-left';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Layers from 'lucide-react-native/icons/layers';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Timer from 'lucide-react-native/icons/timer';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { OutlineKindIconProps } from '../outline.domain';

const kindIcons = {
  routine: RefreshCw,
  view: ArrowRightLeft,
  task: SquareCheck,
  group: Layers,
  step: Timer,
};

export function OutlineKindIcon({ kind, isHere }: OutlineKindIconProps) {
  const colors = useThemeColors();
  const KindIcon = kindIcons[kind];

  return (
    <KindIcon
      size={16}
      color={isHere ? colors.focus : colors.mutedForeground}
      strokeWidth={iconStrokeWidth}
      aria-hidden
    />
  );
}
