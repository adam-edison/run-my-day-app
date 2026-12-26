import Plus from 'lucide-react-native/icons/plus';
import { Pressable, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import type { InsertLineProps } from '../row-controls.domain';

const targetHeight = 28;

export function InsertLine({ label, onPress }: InsertLineProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.place}>
      <Pressable role="button" aria-label={label} style={styles.target} onPress={onPress}>
        {({ pressed }) => (
          <>
            <View style={[styles.line, pressed && styles.pressedLine]} />
            <View style={[styles.plus, pressed && styles.pressedPlus]}>
              <Plus
                size={14}
                color={pressed ? colors.primaryForeground : colors.foreground}
                strokeWidth={2.5}
                aria-hidden
              />
            </View>
          </>
        )}
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  place: { height: 0, zIndex: 1 },
  target: {
    position: 'absolute',
    top: -targetHeight / 2,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    height: targetHeight,
  },
  line: {
    position: 'absolute',
    top: targetHeight / 2 - 1,
    left: 0,
    right: 0,
    borderTopWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primary,
  },
  pressedLine: { borderStyle: 'solid' },
  plus: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
    height: 26,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  pressedPlus: { backgroundColor: colors.primary },
}));
