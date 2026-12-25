import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';

const ICON_CIRCLE_SIZE = 32;

export function RoutineIcon() {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.iconCircle}>
      <RefreshCw
        size={16}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
  },
}));
