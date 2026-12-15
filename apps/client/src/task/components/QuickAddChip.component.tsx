import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, Text } from 'react-native';

import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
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
  const isPhone = useScreenSizeName() === 'phone';
  const isChevronShown = hasMenu && !isPhone;

  return (
    <Pressable
      role="button"
      aria-label={toChipLabel(label, text)}
      aria-haspopup={hasMenu ? 'menu' : undefined}
      aria-expanded={isMenuOpen}
      disabled={!canChoose}
      style={[
        styles.chip,
        text === undefined && styles.iconOnly,
        isChosen && styles.chosen,
        !canChoose && styles.disabled,
      ]}
      onPress={onPress}
    >
      {leading}
      {text !== undefined && (
        <Text numberOfLines={1} style={[styles.text, isChosen && styles.chosenText]}>
          {text}
        </Text>
      )}
      {isChevronShown && (
        <ChevronDown
          size={14}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      )}
    </Pressable>
  );
}

function toChipLabel(label: string, text: string | undefined): string {
  return text === undefined || text === label ? label : `${label}, ${text}`;
}

const useStyles = themedStyles(colors => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 36,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  iconOnly: { width: 36, paddingHorizontal: 0, justifyContent: 'center' },
  chosen: { borderColor: colors.accent, backgroundColor: colors.accent },
  disabled: { opacity: 0.4 },
  text: {
    flexShrink: 1,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
  },
  chosenText: { color: colors.accentForeground },
}));
