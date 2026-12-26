import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { MenuIconProps } from '../task-view.domain';

export function MenuIcon({ icon: Icon }: MenuIconProps) {
  const colors = useThemeColors();
  return (
    <Icon size={18} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
  );
}
