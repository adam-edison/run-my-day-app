import ArrowRightLeft from 'lucide-react-native/icons/arrow-right-left';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { AddOptionRowProps } from '../add-option.domain';
import { toAddOptionText } from '../routine-add.messages';

const kindIcons = {
  create: Plus,
  task: SquareCheck,
  routine: RefreshCw,
  view: ArrowRightLeft,
};

export function AddOptionRow({
  option,
  isHighlighted,
  isHoverShown,
  isDisabled,
  onPress,
}: AddOptionRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isHovered, setHovered] = useState(false);
  const { kind, id, name, caption } = toAddOptionText(option);
  const label = kind === 'create' ? name : `Add ${name}`;
  const Icon = kindIcons[kind];

  return (
    <Pressable
      role="option"
      nativeID={id}
      aria-label={label}
      aria-selected={isHighlighted}
      disabled={isDisabled}
      style={StyleSheet.flatten([
        styles.option,
        ((isHoverShown && isHovered) || isHighlighted) && styles.highlighted,
      ])}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={onPress}
    >
      <View style={styles.kindIcon}>
        <Icon size={15} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      </View>
      <View style={styles.optionText}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {name}
        </ThemedText>
        <ThemedText numberOfLines={1} variant="muted" style={styles.caption}>
          {caption}
        </ThemedText>
      </View>
      <Plus size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: rowMinHeight,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    scrollMarginTop: 31,
  },
  highlighted: { backgroundColor: colors.highlight },
  kindIcon: { alignItems: 'center', justifyContent: 'center', width: 28, height: 28 },
  optionText: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  caption: { fontSize: fontSize.caption, lineHeight: 17 },
}));
