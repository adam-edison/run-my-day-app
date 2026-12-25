import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { QuickAddChipProps } from '../quick-add.domain';

export function QuickAddChip({
  label,
  leading,
  text,
  isChosen = false,
  isMenuOpen,
  canChoose,
  onPress,
}: QuickAddChipProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const hasMenu = isMenuOpen !== undefined;

  return (
    <Pressable
      role="button"
      aria-label={toChipLabel(label, text)}
      aria-haspopup={hasMenu ? 'menu' : undefined}
      aria-expanded={isMenuOpen}
      disabled={!canChoose}
      style={[styles.chip, isChosen && styles.chosen, !canChoose && styles.disabled]}
      onPress={onPress}
    >
      {leading}
      <Text numberOfLines={1} style={[styles.text, isChosen && styles.chosenText]}>
        {text}
      </Text>
      {hasMenu && (
        <ChevronDown
          size={13}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      )}
    </Pressable>
  );
}

function toChipLabel(label: string, text: string): string {
  return text === label ? label : `${label}, ${text}`;
}

const useStyles = themedStyles(colors => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 38,
    maxWidth: '100%',
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  chosen: { borderColor: colors.foreground },
  disabled: { opacity: 0.42 },
  text: {
    flexShrink: 1,
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
  },
  chosenText: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
