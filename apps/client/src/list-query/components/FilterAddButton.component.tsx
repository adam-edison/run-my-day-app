import Plus from 'lucide-react-native/icons/plus';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { FilterAddButtonProps } from '../list-query.domain';

export function FilterAddButton({ label, onPress }: FilterAddButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable role="button" aria-label={label} style={styles.button} onPress={onPress}>
      <Plus size={15} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  text: { color: colors.mutedForeground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
}));
