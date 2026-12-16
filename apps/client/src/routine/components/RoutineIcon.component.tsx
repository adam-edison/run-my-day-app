import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';

const ICON_CIRCLE_SIZE = 32;

export function RoutineIcon() {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.iconCircle}>
      <RefreshCw
        size={16}
        color={colors.accentForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
}));
