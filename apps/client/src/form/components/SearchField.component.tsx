import Search from 'lucide-react-native/icons/search';
import { TextInput, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { SearchFieldProps } from '../form.domain';

export function SearchField({
  ref,
  label,
  value,
  isIconShown = true,
  autoFocus = false,
  style,
  onChangeText,
}: SearchFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={[styles.search, !isIconShown && styles.plainSearch, style]}>
      {isIconShown && (
        <Search
          size={17}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          style={styles.icon}
          aria-hidden
        />
      )}
      <TextInput
        ref={ref}
        aria-label={label}
        placeholder={label}
        placeholderTextColor={colors.mutedForeground}
        autoFocus={autoFocus}
        value={value}
        style={[styles.searchInput, !isIconShown && styles.plainInput]}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  plainSearch: { paddingHorizontal: 0 },
  icon: { flexShrink: 0 },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  plainInput: { height: 42, margin: -1, paddingHorizontal: 13, borderRadius: radius.base },
}));
