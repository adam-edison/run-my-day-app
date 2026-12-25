import { useFocusRing } from '../hooks/use-focus-ring.hook';
import { useThemeColors } from '../hooks/use-theme-colors.hook';

export function FocusRing() {
  const { focus } = useThemeColors();
  useFocusRing(focus);
  return null;
}
