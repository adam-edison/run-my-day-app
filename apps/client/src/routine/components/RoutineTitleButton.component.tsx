import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Play from 'lucide-react-native/icons/play';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { RoutineTitleButtonProps } from '../routine.domain';

const looks = {
  restore: { text: 'Restore', icon: null },
  start: { text: 'Start', icon: Play },
  open: { text: 'Open', icon: ChevronUp },
  resume: { text: 'Resume', icon: Play },
};

export function RoutineTitleButton({ action, isBusy, canPress, onPress }: RoutineTitleButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { text, icon: Icon } = looks[action];

  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      disabled={!canPress || isBusy}
      style={[styles.button, !canPress && styles.disabledButton]}
      onPress={onPress}
    >
      {Icon !== null && (
        <Icon
          size={15}
          color={colors.primaryForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      )}
      <Text style={styles.text}>{text}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: radius.base,
    backgroundColor: colors.primary,
  },
  disabledButton: { opacity: 0.42 },
  text: { color: colors.primaryForeground, fontFamily: fontFamily.semibold, fontSize: 14 },
}));
