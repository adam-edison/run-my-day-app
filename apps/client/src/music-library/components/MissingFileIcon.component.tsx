import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';

export function MissingFileIcon() {
  const { destructive } = useThemeColors();

  return (
    <View role="img" aria-label="File missing">
      <TriangleAlert size={16} color={destructive} strokeWidth={iconStrokeWidth} aria-hidden />
    </View>
  );
}
