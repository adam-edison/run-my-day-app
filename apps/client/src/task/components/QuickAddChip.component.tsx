import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useContext } from 'react';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { QuickAddCompactContext } from '../quick-add.context';
import type { QuickAddChipProps } from '../quick-add.domain';

export function QuickAddChip({
  label,
  leading,
  text,
  isChosen = false,
  isMenuOpen,
  isExpanded,
  canChoose,
  onPress,
}: QuickAddChipProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const isCompact = useContext(QuickAddCompactContext);
  const hasMenu = isMenuOpen !== undefined;
  const isTextShown = text !== undefined && !isCompact;

  return (
    <Pressable
      role="button"
      aria-label={toChipLabel(label, text)}
      aria-haspopup={hasMenu ? 'menu' : undefined}
      aria-expanded={hasMenu ? isMenuOpen : isExpanded}
      disabled={!canChoose}
      style={toChipStyle(styles, { isTextShown, isChosen, canChoose })}
      onPress={onPress}
    >
      {leading}
      {isTextShown && (
        <Text numberOfLines={1} style={[styles.text, isChosen && styles.chosenText]}>
          {text}
        </Text>
      )}
      {hasMenu && !isCompact && (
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

function toChipStyle(
  styles: ReturnType<typeof useStyles>,
  look: { isTextShown: boolean; isChosen: boolean; canChoose: boolean }
) {
  return [
    styles.chip,
    !look.isTextShown && styles.iconOnly,
    look.isChosen && styles.chosen,
    !look.canChoose && styles.disabled,
  ];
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
