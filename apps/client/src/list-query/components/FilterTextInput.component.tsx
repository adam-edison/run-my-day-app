import { TextInput } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { FilterTextInputProps } from '../list-query.domain';

export function FilterTextInput({ label, value, placeholder, onChangeText }: FilterTextInputProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <TextInput
      aria-label={label}
      placeholder={placeholder}
      placeholderTextColor={colors.mutedForeground}
      value={value}
      autoCapitalize="none"
      autoCorrect={false}
      style={styles.input}
      onChangeText={onChangeText}
    />
  );
}

const useStyles = themedStyles(colors => ({
  input: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 64,
    height: 36,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.label,
  },
}));
