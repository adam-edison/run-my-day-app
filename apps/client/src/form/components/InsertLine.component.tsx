import Plus from 'lucide-react-native/icons/plus';
import { Pressable, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { INSERT_LINE_HEIGHT, type InsertLineProps } from '../row-controls.domain';

export function InsertLine({ label, onPress }: InsertLineProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable role="button" aria-label={label} style={styles.target} onPress={onPress}>
      {({ pressed }) => {
        const isActive = pressed;
        const line = [styles.line, isActive && styles.activeLine];
        return (
          <>
            <View style={line} />
            <View style={[styles.plus, isActive && styles.activePlus]}>
              <Plus
                size={16}
                color={isActive ? colors.primaryForeground : colors.accentForeground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            </View>
            <View style={line} />
          </>
        );
      }}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  target: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: INSERT_LINE_HEIGHT,
  },
  line: { flex: 1, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary },
  activeLine: { borderTopWidth: 3, borderStyle: 'solid' },
  plus: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
    height: 26,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    backgroundColor: colors.popover,
  },
  activePlus: { backgroundColor: colors.primary },
}));
