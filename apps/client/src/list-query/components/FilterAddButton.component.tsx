import Plus from 'lucide-react-native/icons/plus';
import { Pressable, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { FilterAddButtonProps } from '../list-query.domain';

export function FilterAddButton({ label, accessibleLabel = label, onPress }: FilterAddButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable role="button" aria-label={accessibleLabel} style={styles.button} onPress={onPress}>
      <Plus size={15} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    height: 38,
    paddingRight: 10,
  },
  text: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: fontSize.label },
}));
