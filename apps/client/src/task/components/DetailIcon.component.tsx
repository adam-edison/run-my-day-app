import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { DetailIconProps } from '../due.domain';

export function DetailIcon({ icon: Icon }: DetailIconProps) {
  const colors = useThemeColors();
  return (
    <Icon size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
  );
}
