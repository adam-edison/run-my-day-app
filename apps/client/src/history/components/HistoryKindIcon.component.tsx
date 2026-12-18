import { View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import { historyKindIcons, type HistoryKindIconProps } from '../history.domain';

export function HistoryKindIcon({ kind }: HistoryKindIconProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const Icon = historyKindIcons[kind];

  return (
    <View style={styles.icon}>
      <Icon size={14} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
}));
