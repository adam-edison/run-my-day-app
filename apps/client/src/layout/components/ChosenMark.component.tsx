import Check from 'lucide-react-native/icons/check';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { ChosenMarkProps } from '../layout.domain';

export function ChosenMark({ isShown = false }: ChosenMarkProps) {
  const colors = useThemeColors();

  if (!isShown) {
    return null;
  }

  return <Check size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />;
}
